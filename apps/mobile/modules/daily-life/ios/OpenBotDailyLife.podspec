Pod::Spec.new do |s|
  s.name           = 'OpenBotDailyLife'
  s.version        = '1.0.0'
  s.summary        = 'Data and actions of the iPhone for OpenBot'
  s.description    = 'Reads the sources that the user switched on, sends them to the paired server, and runs its orders and routines, also without the JavaScript of the app.'
  s.license        = 'PolyForm-Noncommercial-1.0.0'
  s.author         = 'OpenBot'
  s.homepage       = 'https://openbot.run'
  s.platforms      = { :ios => '16.4' }
  s.swift_version  = '5.9'
  s.source         = { git: '' }
  s.static_framework = true
  s.weak_frameworks = 'AlarmKit'
  s.libraries      = 'sqlite3'

  s.dependency 'ExpoModulesCore'
  s.dependency 'ExpoNotifications'
  s.dependency 'OpenBotHealth'

  s.source_files = "**/*.swift"
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'SWIFT_COMPILATION_MODE' => 'wholemodule'
  }
end
