import ExpoModulesCore
import AVFoundation
import WebKit
import JavaScriptCore

public class GatoVideosDownloaderModule: Module {
  private var job: DeviceDownload?

  public func definition() -> ModuleDefinition {
    Name("GatoVideosDownloader")
    AsyncFunction("cancel") {
      self.job?.cancel()
    }.runOnQueue(.main)
    AsyncFunction("download") { (input: String, promise: Promise) in
      guard self.job == nil else {
        promise.reject("BUSY", "Ya hay una descarga en curso.")
        return
      }
      guard let url = URL(string: input), url.scheme?.lowercased() == "https",
            url.host != nil, url.user == nil, url.password == nil else {
        promise.reject("INVALID_URL", "Ingresa un enlace HTTPS válido.")
        return
      }
      let job = DeviceDownload(url: url) { result in
        self.job = nil
        switch result {
        case .success(let file): promise.resolve(file.absoluteString)
        case .failure(let error): promise.reject("DOWNLOAD_FAILED", error.localizedDescription)
        }
      }
      self.job = job
      job.start()
    }.runOnQueue(.main)
  }
}

private enum DownloadFailure: LocalizedError {
  case unavailable, invalidFile, tooLarge, network
  var errorDescription: String? {
    switch self {
    case .unavailable: return "La página no ofrece un video MP4 público compatible."
    case .invalidFile: return "El archivo recibido no es un video compatible."
    case .tooLarge: return "El video supera el límite de 512 MB."
    case .network: return "No se pudo conectar al origen del video."
    }
  }
}

private final class DeviceDownload: NSObject, WKNavigationDelegate, WKDownloadDelegate, URLSessionDownloadDelegate {
  private let source: URL
  private let completion: (Result<URL, Error>) -> Void
  private var web: WKWebView?
  private var poll: Timer?
  private var deadline: Date = .distantPast
  private var started = false
  private var session: URLSession?
  private var browserDownload: WKDownload?
  private var browserDestination: URL?
  private var currentMedia: URL?
  private var youtubeResolving = false
  private var pendingAudio: URL?
  private var videoPart: URL?
  private var audioPart: URL?
  private var exporter: AVAssetExportSession?
  private var oversized = false
  private let limit: Int64 = 512 * 1024 * 1024

  init(url: URL, completion: @escaping (Result<URL, Error>) -> Void) {
    self.source = url
    self.completion = completion
  }

  func start() {
    if source.pathExtension.lowercased() == "mp4" {
      fetch(source)
      return
    }
    let config = WKWebViewConfiguration()
    config.websiteDataStore = .nonPersistent()
    let view = WKWebView(frame: CGRect(x: 0, y: 0, width: 390, height: 844), configuration: config)
    web = view
    view.navigationDelegate = self
    deadline = Date().addingTimeInterval(35)
    view.load(URLRequest(url: source))
    poll = Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { [weak self] _ in
      self?.inspect()
    }
  }

  func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
               decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
    decisionHandler(navigationAction.request.url?.scheme?.lowercased() == "https" ? .allow : .cancel)
  }

  func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
    guard !started, let current = webView.url,
          let host = current.host?.lowercased(),
          host == "instagram.com" || host == "www.instagram.com" else { return }
    let parts = current.pathComponents.filter { $0 != "/" }
    guard parts.count == 2, ["reel", "p", "tv"].contains(parts[0]),
          parts[1].range(of: "^[A-Za-z0-9_-]+$", options: .regularExpression) != nil else { return }
    var embed = URLComponents()
    embed.scheme = "https"
    embed.host = "www.instagram.com"
    embed.path = "/\(parts[0])/\(parts[1])/embed/"
    if let url = embed.url { webView.load(URLRequest(url: url)) }
  }

  private var isYouTube: Bool {
    let host = source.host?.lowercased() ?? ""
    return ["youtube.com", "youtu.be", "youtube-nocookie.com"].contains {
      host == $0 || host.hasSuffix("." + $0)
    }
  }

  private static let youtubeSelection = #"""
  (() => {
    const data = window.ytInitialPlayerResponse?.streamingData;
    if (!data) return '';
    const scripts = Array.from(document.scripts).map(s => s.src);
    const player = window.ytcfg?.get?.('PLAYER_JS_URL') ||
      scripts.find(s => /\/s\/player\/.*\/base\.js/.test(s));
    if (!player) return '';
    function format(f) {
      const cipher = new URLSearchParams(f.signatureCipher || f.cipher || '');
      const raw = f.url || cipher.get('url');
      if (!raw) return null;
      const u = new URL(raw);
      if (u.protocol !== 'https:' || !u.hostname.endsWith('.googlevideo.com')) return null;
      return { url: raw, s: cipher.get('s') || '', sp: cipher.get('sp') || 'signature',
               n: u.searchParams.get('n') || '' };
    }
    const muxed = (data.formats || []).find(f => /video\/mp4/i.test(f.mimeType) && /mp4a/i.test(f.mimeType));
    const video = (data.adaptiveFormats || []).find(f => /video\/mp4/i.test(f.mimeType) && /avc1/i.test(f.mimeType));
    const audio = (data.adaptiveFormats || []).find(f => /audio\/mp4/i.test(f.mimeType));
    const selected = muxed ? [format(muxed)] : video && audio ? [format(video), format(audio)] : [];
    if (!selected.length || selected.some(f => !f)) return '';
    return JSON.stringify({ player: new URL(player, location.href).href, formats: selected });
  })()
  """#

  private struct YouTubeFormat: Decodable {
    let url: String
    let s: String
    let sp: String
    let n: String
  }
  private struct YouTubeSelection: Decodable {
    let player: String
    let formats: [YouTubeFormat]
  }

  private func inspectYouTube(_ web: WKWebView) {
    guard !youtubeResolving else { return }
    web.evaluateJavaScript(Self.youtubeSelection) { [weak self] value, _ in
      guard let self = self, !self.started, !self.finished, !self.youtubeResolving,
            let text = value as? String, let data = text.data(using: .utf8),
            let selection = try? JSONDecoder().decode(YouTubeSelection.self, from: data),
            let playerURL = URL(string: selection.player), playerURL.scheme == "https",
            let host = playerURL.host?.lowercased(),
            (host == "youtube.com" || host.hasSuffix(".youtube.com")),
            playerURL.path.hasPrefix("/s/player/"), playerURL.path.hasSuffix(".js"),
            (1...2).contains(selection.formats.count) else { return }
      self.youtubeResolving = true
      Task { @MainActor in
        do {
          let (player, response) = try await URLSession.shared.data(from: playerURL)
          guard (response as? HTTPURLResponse)?.statusCode == 200,
                player.count < 12_000_000, let script = String(data: player, encoding: .utf8) else {
            throw DownloadFailure.unavailable
          }
          let urls = try await Task.detached(priority: .userInitiated) {
            try Self.solveYouTube(selection, player: script)
          }.value
          guard !self.finished, !self.started, let first = urls.first else { return }
          if urls.count == 2 { self.pendingAudio = urls[1] }
          self.fetch(first)
        } catch {
          if !self.finished { self.finish(.failure(DownloadFailure.unavailable)) }
        }
      }
    }
  }

  private static func solveYouTube(_ selection: YouTubeSelection, player: String) throws -> [URL] {
    guard let libURL = Bundle.main.url(forResource: "gatovideos-ejs-lib", withExtension: "js"),
          let coreURL = Bundle.main.url(forResource: "gatovideos-ejs-core", withExtension: "js") else {
      throw DownloadFailure.unavailable
    }
    let lib = try String(contentsOf: libURL, encoding: .utf8)
    let core = try String(contentsOf: coreURL, encoding: .utf8)
    guard let context = JSContext() else { throw DownloadFailure.unavailable }
    context.evaluateScript(lib)
    context.evaluateScript("""
      function require(name) { return (lib?.lib ?? lib)[name]; }
      if (typeof structuredClone !== 'function') {
        globalThis.structuredClone = function(x) { return JSON.parse(JSON.stringify(x)); };
      }
      """)
    context.evaluateScript(core)
    var requests = [[String: Any]]()
    let ns = Array(Set(selection.formats.map(\.n).filter { !$0.isEmpty }))
    let sigs = Array(Set(selection.formats.map(\.s).filter { !$0.isEmpty }))
    if !ns.isEmpty { requests.append(["type": "n", "challenges": ns]) }
    if !sigs.isEmpty { requests.append(["type": "sig", "challenges": sigs]) }
    let input: [String: Any] = ["type": "player", "player": player, "requests": requests, "output_preprocessed": false]
    let json = try JSONSerialization.data(withJSONObject: input)
    context.setObject(String(decoding: json, as: UTF8.self), forKeyedSubscript: "gatoInput" as NSString)
    guard let result = context.evaluateScript("JSON.stringify(jsc.default(JSON.parse(gatoInput)))")?.toString(),
          let resultData = result.data(using: .utf8),
          let object = try JSONSerialization.jsonObject(with: resultData) as? [String: Any],
          let responses = object["responses"] as? [[String: Any]] else { throw DownloadFailure.unavailable }
    var solved = [String: [String: String]]()
    for (request, response) in zip(requests, responses) {
      if let type = request["type"] as? String, let data = response["data"] as? [String: String] {
        solved[type] = data
      }
    }
    let allowed = CharacterSet.alphanumerics.union(CharacterSet(charactersIn: "-_"))
    func encode(_ value: String) -> String { value.addingPercentEncoding(withAllowedCharacters: allowed) ?? "" }
    return try selection.formats.map { f in
      var raw = f.url
      if !f.n.isEmpty {
        guard let n = solved["n"]?[f.n], !n.isEmpty else { throw DownloadFailure.unavailable }
        let parts = raw.components(separatedBy: "?")
        guard parts.count == 2 else { throw DownloadFailure.unavailable }
        let query = parts[1].components(separatedBy: "&").map {
          $0.hasPrefix("n=") ? "n=" + encode(n) : $0
        }.joined(separator: "&")
        raw = parts[0] + "?" + query
      }
      if !f.s.isEmpty {
        guard let sig = solved["sig"]?[f.s], !sig.isEmpty,
              f.sp.range(of: "^[A-Za-z0-9_]+$", options: .regularExpression) != nil else {
          throw DownloadFailure.unavailable
        }
        raw += (raw.contains("?") ? "&" : "?") + f.sp + "=" + encode(sig)
      }
      guard let url = URL(string: raw), url.scheme == "https",
            url.host?.hasSuffix(".googlevideo.com") == true else { throw DownloadFailure.unavailable }
      return url
    }
  }

  private func inspect() {
    guard !started, let web = web else { return }
    if Date() > deadline {
      finish(.failure(DownloadFailure.unavailable))
      return
    }
    if isYouTube {
      inspectYouTube(web)
      return
    }
    inspectPage()
  }

  private func inspectPage() {
    guard !started, let web = web else { return }
    let script = #"""
    (() => {
      const candidates = [];
      const add = (v, type = '') => {
        if (!v || typeof v !== 'string') return;
        try {
          const u = new URL(v, location.href);
          if (u.protocol !== 'https:') return;
          const mp4 = /video\/mp4/i.test(type) || /\.mp4(?:$|[?#])/i.test(u.href)
            || /[?&]mime=video(?:%2F|\/)mp4/i.test(u.href);
          if (mp4 && !candidates.includes(u.href)) candidates.push(u.href);
        } catch (_) {}
      };
      const host = location.hostname.toLowerCase();
      const isHost = (name) => host === name || host.endsWith('.' + name);
      if (isHost('linkedin.com')) {
        for (const video of document.querySelectorAll('video[data-sources]')) {
          try {
            const sources = JSON.parse(video.getAttribute('data-sources') || '[]');
            for (const item of sources) {
              const media = new URL(item.src);
              if ((media.hostname === 'licdn.com' || media.hostname.endsWith('.licdn.com')) &&
                  item.type === 'video/mp4') add(item.src, item.type);
            }
          } catch (_) {}
        }
      }
      if (isHost('vimeo.com')) {
        for (const link of document.querySelectorAll('a[download][href]')) {
          const href = link.href || '';
          const name = link.getAttribute('download') || '';
          if (link.type === 'video/mp4' || /\.mp4(?:$|[?#])/i.test(href) || /\.mp4$/i.test(name)) {
            add(href, 'video/mp4');
          }
        }
        return candidates[0] || '';
      }
      const formats = window.ytInitialPlayerResponse?.streamingData?.formats || [];
      for (const f of formats) {
        if (/video\/mp4/i.test(f.mimeType || '') && /mp4a/i.test(f.mimeType || '')) add(f.url, f.mimeType);
      }
      for (const v of document.querySelectorAll('video, video source')) {
        add(v.currentSrc, v.type || '');
        add(v.src, v.type || '');
      }
      const ogType = document.querySelector('meta[property="og:video:type"]')?.content || '';
      for (const m of document.querySelectorAll('meta[property="og:video:secure_url"],meta[property="og:video:url"],meta[property="og:video"]')) {
        add(m.content, ogType);
      }
      if (isHost('tiktok.com')) {
        try {
          const data = JSON.parse(document.getElementById('__UNIVERSAL_DATA_FOR_REHYDRATION__')?.textContent || '{}');
          const scope = data?.__DEFAULT_SCOPE__ || {};
          for (const detail of [scope['webapp.reflow.video.detail'], scope['webapp.video-detail']]) {
            const video = detail?.itemInfo?.itemStruct?.video;
            add(video?.playAddr, 'video/mp4');
          }
        } catch (_) {}
      }
      if (isHost('instagram.com') || isHost('facebook.com')) {
        for (const element of document.querySelectorAll('script')) {
          const content = element.textContent || '';
          const fields = /"(?:video_url|browser_native_hd_url|browser_native_sd_url)"\s*:\s*("(?:\\.|[^"\\])*")/g;
          let text = content;
          for (let depth = 0; depth < 3; depth++) {
            for (const match of text.matchAll(fields)) {
              try {
                const value = JSON.parse(match[1]);
                if (typeof value === 'string' && !value.includes('\\')) add(value, 'video/mp4');
              } catch (_) {}
            }
            text = text.replace(/\\(["\\])/g, '$1');
          }
        }
      }
      return candidates[0] || '';
    })()
    """#
    web.evaluateJavaScript(script) { [weak self] value, _ in
      guard let self = self, !self.started, let text = value as? String,
            let url = URL(string: text), url.scheme == "https" else { return }
      self.fetch(url)
    }
  }

  private func fetch(_ media: URL) {
    guard !started else { return }
    started = true
    currentMedia = media
    poll?.invalidate()
    poll = nil
    let host = source.host?.lowercased() ?? ""
    let browserRequired = ["tiktok.com", "youtube.com", "youtu.be", "youtube-nocookie.com"]
      .contains { host == $0 || host.hasSuffix("." + $0) }
    if browserRequired, web != nil {
      beginBrowserDownload(media)
      return
    }
    startSession(media)
  }

  private func beginBrowserDownload(_ media: URL) {
    guard let web = web else { finish(.failure(DownloadFailure.network)); return }
    currentMedia = media
    web.startDownload(using: mediaRequest(media)) { [weak self] download in
      guard let self = self, !self.finished else {
        download.cancel { _ in }
        return
      }
      self.browserDownload = download
      download.delegate = self
      self.deadline = Date().addingTimeInterval(600)
      self.poll = Timer.scheduledTimer(withTimeInterval: 1, repeats: true) { [weak self] _ in
        self?.checkBrowserDownload()
      }
    }
  }

  private func checkBrowserDownload() {
    guard let download = browserDownload, !finished else { return }
    if download.progress.completedUnitCount > limit || download.progress.totalUnitCount > limit {
      download.cancel { _ in }
      finish(.failure(DownloadFailure.tooLarge))
    } else if Date() > deadline {
      download.cancel { _ in }
      finish(.failure(DownloadFailure.network))
    }
  }

  private func mediaRequest(_ media: URL) -> URLRequest {
    var request = URLRequest(url: media)
    request.timeoutInterval = 120
    if media != source {
      let page = web?.url ?? source
      if let scheme = page.scheme, let host = page.host {
        request.setValue("\(scheme)://\(host)/", forHTTPHeaderField: "Referer")
      }
    }
    return request
  }

  private func startSession(_ media: URL) {
    let config = URLSessionConfiguration.ephemeral
    config.timeoutIntervalForResource = 600
    config.waitsForConnectivity = false
    let session = URLSession(configuration: config, delegate: self, delegateQueue: .main)
    self.session = session
    var request = mediaRequest(media)
    if let web = web {
      web.evaluateJavaScript("navigator.userAgent") { [weak self] value, _ in
        guard let self = self, !self.finished else { return }
        if let agent = value as? String { request.setValue(agent, forHTTPHeaderField: "User-Agent") }
        web.configuration.websiteDataStore.httpCookieStore.getAllCookies { [weak self] cookies in
          guard let self = self, !self.finished else { return }
          let host = media.host?.lowercased() ?? ""
          let matching = cookies.filter {
            let domain = $0.domain.lowercased().trimmingCharacters(in: CharacterSet(charactersIn: "."))
            let path = media.path.isEmpty ? "/" : media.path
            return (host == domain || host.hasSuffix("." + domain)) &&
              path.hasPrefix($0.path) && (!$0.isSecure || media.scheme == "https")
          }
          for (name, value) in HTTPCookie.requestHeaderFields(with: matching) {
            request.setValue(value, forHTTPHeaderField: name)
          }
          session.downloadTask(with: request).resume()
        }
      }
    } else {
      session.downloadTask(with: request).resume()
    }
  }

  func download(_ download: WKDownload, decideDestinationUsing response: URLResponse,
                suggestedFilename: String, completionHandler: @escaping (URL?) -> Void) {
    guard let http = response as? HTTPURLResponse, (200..<300).contains(http.statusCode),
          response.expectedContentLength <= limit else {
      completionHandler(nil)
      return
    }
    let destination = FileManager.default.temporaryDirectory
      .appendingPathComponent("gatovideos-\(UUID().uuidString).mp4")
    browserDestination = destination
    completionHandler(destination)
  }

  func downloadDidFinish(_ download: WKDownload) {
    guard let destination = browserDestination else {
      finish(.failure(DownloadFailure.network))
      return
    }
    browserDestination = nil
    browserDownload?.delegate = nil
    browserDownload = nil
    poll?.invalidate()
    poll = nil
    if let audio = pendingAudio {
      videoPart = destination
      pendingAudio = nil
      beginBrowserDownload(audio)
    } else if let video = videoPart {
      audioPart = destination
      merge(video: video, audio: destination)
    } else {
      validate(destination)
    }
  }

  private func merge(video: URL, audio: URL) {
    Task { @MainActor in
      do {
        let videoAsset = AVURLAsset(url: video)
        let audioAsset = AVURLAsset(url: audio)
        guard let videoTrack = try await videoAsset.loadTracks(withMediaType: .video).first,
              let audioTrack = try await audioAsset.loadTracks(withMediaType: .audio).first else {
          throw DownloadFailure.invalidFile
        }
        let videoDuration = try await videoAsset.load(.duration)
        let audioDuration = try await audioAsset.load(.duration)
        let duration = CMTimeMinimum(videoDuration, audioDuration)
        guard duration.isNumeric, duration > .zero else { throw DownloadFailure.invalidFile }
        let composition = AVMutableComposition()
        guard let outVideo = composition.addMutableTrack(withMediaType: .video, preferredTrackID: kCMPersistentTrackID_Invalid),
              let outAudio = composition.addMutableTrack(withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid) else {
          throw DownloadFailure.invalidFile
        }
        let range = CMTimeRange(start: .zero, duration: duration)
        try outVideo.insertTimeRange(range, of: videoTrack, at: .zero)
        try outAudio.insertTimeRange(range, of: audioTrack, at: .zero)
        outVideo.preferredTransform = try await videoTrack.load(.preferredTransform)
        guard !finished, let export = AVAssetExportSession(asset: composition, presetName: AVAssetExportPresetPassthrough) else {
          throw DownloadFailure.invalidFile
        }
        let output = FileManager.default.temporaryDirectory
          .appendingPathComponent("gatovideos-\(UUID().uuidString).mp4")
        export.outputURL = output
        export.outputFileType = .mp4
        exporter = export
        export.exportAsynchronously { [weak self, weak export] in
          DispatchQueue.main.async {
            guard let self = self, let export = export else { return }
            if export.status == .completed && !self.finished {
              self.validate(output)
            } else {
              try? FileManager.default.removeItem(at: output)
              self.finish(.failure(DownloadFailure.invalidFile))
            }
          }
        }
      } catch {
        finish(.failure(DownloadFailure.invalidFile))
      }
    }
  }

  func download(_ download: WKDownload, didFailWithError error: Error, resumeData: Data?) {
    guard !finished else { return }
    if let destination = browserDestination {
      try? FileManager.default.removeItem(at: destination)
      browserDestination = nil
    }
    browserDownload?.delegate = nil
    browserDownload = nil
    if videoPart != nil || pendingAudio != nil {
      finish(.failure(DownloadFailure.network))
    } else if let media = currentMedia {
      startSession(media)
    } else {
      finish(.failure(DownloadFailure.network))
    }
  }

  func urlSession(_ session: URLSession, task: URLSessionTask,
                  willPerformHTTPRedirection response: HTTPURLResponse,
                  newRequest request: URLRequest,
                  completionHandler: @escaping (URLRequest?) -> Void) {
    completionHandler(request.url?.scheme?.lowercased() == "https" ? request : nil)
  }

  func urlSession(_ session: URLSession, downloadTask: URLSessionDownloadTask,
                  didWriteData bytesWritten: Int64, totalBytesWritten: Int64,
                  totalBytesExpectedToWrite: Int64) {
    if totalBytesWritten > limit || totalBytesExpectedToWrite > limit {
      oversized = true
      downloadTask.cancel()
    }
  }

  func urlSession(_ session: URLSession, downloadTask: URLSessionDownloadTask,
                  didFinishDownloadingTo location: URL) {
    guard let response = downloadTask.response as? HTTPURLResponse,
          (200..<300).contains(response.statusCode), !oversized else {
      finish(.failure(DownloadFailure.network))
      return
    }
    let destination = FileManager.default.temporaryDirectory
      .appendingPathComponent("gatovideos-\(UUID().uuidString).mp4")
    do {
      try FileManager.default.moveItem(at: location, to: destination)
    } catch {
      finish(.failure(error))
      return
    }
    validate(destination)
  }

  private func validate(_ destination: URL) {
    Task { @MainActor in
      do {
        let size = try destination.resourceValues(forKeys: [.fileSizeKey]).fileSize ?? 0
        guard Int64(size) <= limit else { throw DownloadFailure.tooLarge }
        let asset = AVURLAsset(url: destination)
        let tracks = try await asset.loadTracks(withMediaType: .video)
        let playable = try await asset.load(.isPlayable)
        guard !tracks.isEmpty, playable else { throw DownloadFailure.invalidFile }
        if self.finished {
          try? FileManager.default.removeItem(at: destination)
        } else {
          self.finish(.success(destination))
        }
      } catch {
        try? FileManager.default.removeItem(at: destination)
        self.finish(.failure(DownloadFailure.invalidFile))
      }
    }
  }

  func urlSession(_ session: URLSession, task: URLSessionTask, didCompleteWithError error: Error?) {
    if error != nil {
      finish(.failure(oversized ? DownloadFailure.tooLarge : DownloadFailure.network))
    }
  }

  func cancel() {
    browserDownload?.cancel { _ in }
    session?.invalidateAndCancel()
    finish(.failure(CancellationError()))
  }

  private var finished = false
  private func finish(_ result: Result<URL, Error>) {
    guard !finished else { return }
    finished = true
    browserDownload?.delegate = nil
    browserDownload = nil
    if exporter?.status == .exporting { exporter?.cancelExport() }
    exporter = nil
    if let video = videoPart { try? FileManager.default.removeItem(at: video) }
    if let audio = audioPart { try? FileManager.default.removeItem(at: audio) }
    videoPart = nil
    audioPart = nil
    if let destination = browserDestination { try? FileManager.default.removeItem(at: destination) }
    browserDestination = nil
    poll?.invalidate()
    poll = nil
    web?.stopLoading()
    web?.removeFromSuperview()
    web?.navigationDelegate = nil
    web = nil
    session?.finishTasksAndInvalidate()
    session = nil
    completion(result)
  }
}
