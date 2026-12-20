const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('modules/gatovideos-downloader/ios/GatoVideosDownloaderModule.swift', 'utf8');
const script = source.match(/let script = #"""([\s\S]*?)"""#/)[1];
function resolve({ formats = [], videos = [], metas = [], scripts = [], links = [], host = 'www.youtube.com', data = {} } = {}) {
  return vm.runInNewContext(script, {
    URL, location: { href: 'https://' + host + '/video', hostname: host },
    window: { ytInitialPlayerResponse: { streamingData: { formats } } },
    document: {
      querySelector: () => null,
      getElementById: () => ({ textContent: JSON.stringify(data) }),
      querySelectorAll: (selector) => selector === 'a[download][href]' ? links : selector.startsWith('video') ? videos : selector === 'script' ? scripts : metas,
    },
  });
}
assert.equal(resolve({ formats: [{ mimeType: 'video/mp4; codecs="avc1, mp4a"', url: 'https://cdn.example/v?mime=video%2Fmp4' }] }),
  'https://cdn.example/v?mime=video%2Fmp4');
assert.equal(resolve({ videos: [{ currentSrc: 'blob:https://example.com/id', src: 'https://cdn.example/test.mp4' }] }),
  'https://cdn.example/test.mp4');
assert.equal(resolve({ metas: [{ content: 'https://cdn.example/clip.mp4' }] }), 'https://cdn.example/clip.mp4');
assert.equal(resolve({ formats: [{ mimeType: 'video/mp4; codecs="avc1"', url: 'https://cdn.example/video.mp4' }] }), '');
assert.equal(resolve({ metas: [{ content: 'http://cdn.example/clip.mp4' }] }), '');
assert.equal(resolve({ host: 'www.tiktok.com', data: { __DEFAULT_SCOPE__: {
  'webapp.video-detail': { itemInfo: { itemStruct: { video: { playAddr: 'https://cdn.example/play' } } } },
} } }), 'https://cdn.example/play');
assert.equal(resolve({ host: 'www.facebook.com', scripts: [{ textContent: '{"browser_native_hd_url":"https://cdn.example/video"}' }] }),
  'https://cdn.example/video');
assert.equal(resolve({ host: 'www.instagram.com', scripts: [{ textContent: '{"video_url":"https://cdn.example/video"}' }] }),
  'https://cdn.example/video');
console.log('PASS: resolución de video público');
const escaped = JSON.stringify(JSON.stringify({ video_url: 'https://cdn.example/path/video.mp4?sig=abc&x=1' }));
assert.equal(resolve({ host: 'www.instagram.com', scripts: [{ textContent: escaped }] }),
  'https://cdn.example/path/video.mp4?sig=abc&x=1');
assert.equal(resolve({ host: 'www.linkedin.com', videos: [{
  getAttribute: () => JSON.stringify([{ src: 'https://dms.licdn.com/playlist/vid/test', type: 'video/mp4' }]),
}] }), 'https://dms.licdn.com/playlist/vid/test');
assert.equal(resolve({ host: 'www.linkedin.com', videos: [{
  getAttribute: () => JSON.stringify([{ src: 'https://evil.example/test', type: 'video/mp4' }]),
}] }), '');
assert.equal(resolve({ host: 'vimeo.com', videos: [{ src: 'https://cdn.example/video.mp4' }] }), '');
assert.equal(resolve({ host: 'vimeo.com', links: [{
  href: 'https://cdn.example/video.mp4', getAttribute: () => 'video.mp4',
}] }), 'https://cdn.example/video.mp4');
assert.equal(resolve({ host: 'vt.tiktok.com', data: { __DEFAULT_SCOPE__: {
  'webapp.reflow.video.detail': { itemInfo: { itemStruct: { video: { playAddr: 'https://cdn.example/stream' } } } },
} } }), 'https://cdn.example/stream');
assert.equal(resolve({ formats: [{
  mimeType: 'video/mp4; codecs="avc1.42001E, mp4a.40.2"', url: 'https://cdn.example/stream?mime=video%2Fmp4&sig=abc',
}] }), 'https://cdn.example/stream?mime=video%2Fmp4&sig=abc');
