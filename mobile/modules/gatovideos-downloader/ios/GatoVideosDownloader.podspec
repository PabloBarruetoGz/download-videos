Pod::Spec.new do |s|
  s.name = 'GatoVideosDownloader'
  s.version = '1.0.0'
  s.summary = 'On-device video downloads for GatoVideos'
  s.description = 'Resolves public media and downloads it on the device.'
  s.license = { :type => 'MIT' }
  s.author = 'GatoVideos'
  s.homepage = 'https://example.com/gatovideos'
  s.source = { :git => 'https://example.com/gatovideos.git' }
  s.platforms = { :ios => '16.4' }
  s.swift_version = '5.9'
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.frameworks = 'WebKit', 'AVFoundation', 'JavaScriptCore'
  s.resources = 'Resources/*'
  s.source_files = '**/*.swift'
end
