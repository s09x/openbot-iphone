const VERSION = "1.4.102";
const LEFT_OUT = ["./plugins/with-update-channel", "./plugins/with-wear-app", "./plugins/with-watch-targets"];
const EXTENSIONS = ["./plugins/with-widget-intents", "expo-widgets", "./plugins/with-notification-service"];
const hasExtensions = process.env.OPENBOT_OWN_BUILD_EXTENSIONS === "1";

/** @type {Record<string, (options: any) => object>} */
const OPTIONS = {
  "./plugins/with-car-play": () => ({ enabled: false }),
  "./plugins/with-share-target": (options) => ({ ...options, ios: { ...options.ios, enabled: hasExtensions } }),
  "expo-widgets": (options) => ({ ...options, enablePushNotifications: false }),
};

/** @param {NonNullable<import('expo/config').ExpoConfig["plugins"]>[number]} plugin */
function ownPlugin(plugin) {
  const [name, options] = Array.isArray(plugin) ? plugin : [plugin];
  if (!name || LEFT_OUT.includes(name) || (!hasExtensions && EXTENSIONS.includes(name))) return [];
  const change = OPTIONS[name];
  return change ? [[name, change(options ?? {})]] : [plugin];
}

/** @param {import('expo/config').ExpoConfig} config */
module.exports.withoutOpenBotServices = ({ runtimeVersion: _runtimeVersion, ...config }) => ({
  ...config,
  version: VERSION,
  ios: { ...config.ios, infoPlist: { ...config.ios?.infoPlist, OpenBotPrivateStorage: !hasExtensions } },
  updates: { enabled: false },
  plugins: config.plugins?.flatMap(ownPlugin),
});
