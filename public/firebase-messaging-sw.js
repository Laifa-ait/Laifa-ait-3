/* Firebase Cloud Messaging Service Worker (public config injected via /firebase-messaging-sw.js or /firebase-messaging-config.js) */
const swParams = new URL(self.location.href).searchParams;
const FIREBASE_SDK_VERSION = "12.13.0";

function resolveFirebaseConfig() {
  const fromGlobal = self.__OLMART_FIREBASE_CONFIG__;
  if (fromGlobal && fromGlobal.apiKey && fromGlobal.projectId) {
    return fromGlobal;
  }
  const apiKey = swParams.get("apiKey");
  const projectId = swParams.get("projectId");
  const appId = swParams.get("appId");
  const messagingSenderId = swParams.get("messagingSenderId");
  if (!apiKey || !projectId || !appId || !messagingSenderId) {
    return null;
  }
  return {
    apiKey,
    authDomain: swParams.get("authDomain") || `${projectId}.firebaseapp.com`,
    projectId,
    storageBucket: swParams.get("storageBucket") || `${projectId}.firebasestorage.app`,
    messagingSenderId,
    appId,
  };
}

const config = resolveFirebaseConfig();

if (config) {
  importScripts(`https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}/firebase-app-compat.js`);
  importScripts(`https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}/firebase-messaging-compat.js`);

  if (self.firebase && typeof self.firebase.initializeApp === "function") {
    self.firebase.initializeApp(config);
    const messaging = self.firebase.messaging();

    messaging.onBackgroundMessage((payload) => {
      const notif = payload && payload.notification ? payload.notification : {};
      const data = payload && payload.data ? payload.data : {};
      const title =
        typeof notif.title === "string" && notif.title.trim()
          ? notif.title.trim()
          : typeof data.title === "string" && data.title.trim()
          ? data.title.trim()
          : "OLMART";
      const body =
        typeof notif.body === "string" && notif.body.trim()
          ? notif.body.trim()
          : typeof data.body === "string" && data.body.trim()
          ? data.body.trim()
          : "";
      const icon =
        typeof notif.icon === "string" && notif.icon.startsWith("/")
          ? notif.icon
          : "/olmart_logo.svg";

      return self.registration.showNotification(title, {
        body,
        icon,
        data,
      });
    });
  }
}
