/*
 * Firebase Web SDK configuration.
 * Web apiKey is public by design. Access control belongs in Authentication
 * and Firestore Security Rules; never place service-account secrets here.
 */
(() => {
  const firebase = window.firebase;
  if (!firebase) {
    console.error('[Едоварня] Firebase SDK не загрузился. Проверьте подключение к интернету.');
    return;
  }

  const firebaseConfig = {
    apiKey: 'AIzaSyDNVKW2mVWQm3r1QJbtEv5JiK342Jtldcg',
    authDomain: 'edavarnya-app.firebaseapp.com',
    projectId: 'edavarnya-app',
    storageBucket: 'edavarnya-app.firebasestorage.app',
    messagingSenderId: '1097287328119',
    appId: '1:1097287328119:web:19b212c9b89c161edcc172',
    measurementId: 'G-SFGXKS66SQ'
  };

  try {
    window.firebaseApp = firebase.apps.length ? firebase.app() : firebase.initializeApp(firebaseConfig);
    window.db = firebase.firestore();
    window.firebaseConfig = firebaseConfig;
  } catch (error) {
    console.error('[Едоварня] Не удалось инициализировать Firebase:', error);
  }
})();
