Pod::Spec.new do |s|
  s.name             = 'sleipnir_face_blur'
  s.version          = '1.2.1'
  s.summary          = 'Pixelates faces in the camera video before it is sent.'
  s.description      = 'Sleipnir Patch: hooks into flutter_webrtc camera frames and pixelates faces found by Apple Vision.'
  s.homepage         = 'https://github.com/olympusmajoris-star/sleipnir-ai'
  s.license          = { :type => 'Proprietary', :text => 'Copyright Sleipnir. All rights reserved.' }
  s.author           = { 'Sleipnir' => 'olympusmajoris@gmail.com' }
  s.source           = { :path => '.' }
  s.source_files     = 'Classes/**/*.{h,m}'
  s.public_header_files = 'Classes/SleipnirFaceBlurPlugin.h'
  s.dependency 'Flutter'
  # The wake-word engine (sherpa-onnx 2.0.4, Apache 2.0), device build only.
  s.vendored_frameworks = 'Frameworks/SherpaOnnxC.xcframework'
  s.resource_bundles = { 'sleipnir_ears' => ['Assets/*'] }
  s.frameworks       = 'AVFoundation', 'Vision', 'CoreImage', 'CoreVideo', 'QuartzCore'
  s.ios.deployment_target = '13.0'
  s.static_framework = true
end
