import CoreLocation
import Flutter
import UIKit
import UserNotifications

@main
@objc class AppDelegate: FlutterAppDelegate, FlutterImplicitEngineDelegate {
  override func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]?
  ) -> Bool {
    // Ezan bildirimlerinin uygulama açıkken de gösterilmesi için (flutter_local_notifications)
    UNUserNotificationCenter.current().delegate = self as? UNUserNotificationCenterDelegate
    return super.application(application, didFinishLaunchingWithOptions: launchOptions)
  }

  func didInitializeImplicitFlutterEngine(_ engineBridge: FlutterImplicitEngineBridge) {
    GeneratedPluginRegistrant.register(with: engineBridge.pluginRegistry)
    if let registrar = engineBridge.pluginRegistry.registrar(forPlugin: "TheKuranHeading") {
      HeadingStreamHandler.register(with: registrar)
    }
  }
}

/// Kıble pusulası için cihaz yönü: [manyetik yön, gerçek yön (-1: bilinmiyor), doğruluk].
/// Yön bilgisi konum izni gerektirmez; gerçek (coğrafi) yön yalnızca konum izni
/// verilmişse gelir, aksi hâlde uygulama manyetik sapmayı kendisi ekler.
final class HeadingStreamHandler: NSObject, FlutterStreamHandler, CLLocationManagerDelegate {
  private static var instance: HeadingStreamHandler?
  private let manager = CLLocationManager()
  private var sink: FlutterEventSink?

  static func register(with registrar: FlutterPluginRegistrar) {
    let handler = HeadingStreamHandler()
    instance = handler
    let channel = FlutterEventChannel(name: "the_kuran/heading", binaryMessenger: registrar.messenger())
    channel.setStreamHandler(handler)
  }

  func onListen(withArguments arguments: Any?, eventSink events: @escaping FlutterEventSink) -> FlutterError? {
    guard CLLocationManager.headingAvailable() else {
      return FlutterError(code: "unavailable", message: "Bu cihazda pusula yok", details: nil)
    }
    sink = events
    manager.delegate = self
    manager.headingFilter = 1
    manager.headingOrientation = .portrait
    manager.startUpdatingHeading()
    return nil
  }

  func onCancel(withArguments arguments: Any?) -> FlutterError? {
    manager.stopUpdatingHeading()
    sink = nil
    return nil
  }

  func locationManager(_ manager: CLLocationManager, didUpdateHeading newHeading: CLHeading) {
    sink?([newHeading.magneticHeading, newHeading.trueHeading, newHeading.headingAccuracy])
  }

  func locationManagerShouldDisplayHeadingCalibration(_ manager: CLLocationManager) -> Bool {
    return true
  }
}
