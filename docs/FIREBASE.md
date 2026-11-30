# Firebase и Firestore

## Клиентская конфигурация

Файл: `src/js/core/firebase-config.js`.

В проекте используется Firebase Web SDK Compat 10.7.1, потому что существующая логика обращается к `firebase.firestore()` и `firebase.auth()`. Веб-конфигурация видима в браузере по назначению. Не добавляйте сюда service-account credentials или приватные ключи.

## Используемые коллекции

- `menu/{dishId}`: `title`, `description`, `category`, `price`, `imageUrl`, `isAvailable`.
- `users/{uid}`: `uid`, `email`, `firstName`, `lastName`, `phone`, `role`, `createdAt`.
- `reviews/{reviewId}`: `userId`, `name`, `rating` (1–5), `text`, `createdAt`, `isPublished`.
- `orders/{orderId}`: `userId`, `addressId`, `customer`, `deliveryAddress`, `status`, `isPaid`, `paymentMethod`, `subtotal`, `discountAmount`, `promoCode`, `deliveryFee`, `total`, `currency`, `createdAt`.
- `order_items/{itemId}`: `orderId`, `dishId`, `dishTitle`, `priceAtOrder`, `quantity`, `total`.
- `addresses/{addressId}`: `userId`, `city`, `street`, `building`, `apartment`, `entrance`, `floor`, `comment`, `createdAt`.
- `settings/app_config`: `minOrderAmount`, `freeDeliveryThreshold`, `deliveryCost`.
- `promocodes/{CODE}`: `discountPercent`, `isActive`.

## Настройка Authentication

1. Откройте Firebase Console и выберите проект `edavarnya-app`.
2. В разделе Authentication → Sign-in method включите Email/Password.
3. В Authentication → Settings → Authorized domains добавьте домен опубликованного сайта. Для локальной разработки используйте `localhost`.
4. Убедитесь, что для восстановления пароля настроены шаблоны писем.

## Пример базовых Firestore Rules для учебного проекта

Перед публикацией правил проверьте их на актуальной схеме данных проекта. Эти правила — отправная точка, а не универсальная production-политика.

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function signedIn() { return request.auth != null; }
    function owns(uid) { return signedIn() && request.auth.uid == uid; }

    match /menu/{dishId} {
      allow read: if true;
      allow write: if false;
    }
    match /settings/{docId} {
      allow read: if true;
      allow write: if false;
    }
    match /promocodes/{code} {
      allow read: if true;
      allow write: if false;
    }
    match /users/{uid} {
      allow read: if owns(uid);
      allow create, update: if owns(uid)
        && request.resource.data.uid == request.auth.uid
        && request.resource.data.email == request.auth.token.email
        && request.resource.data.role == "customer";
      allow delete: if false;
    }
    match /addresses/{addressId} {
      allow read: if signedIn() && resource.data.userId == request.auth.uid;
      allow create: if signedIn()
        && request.resource.data.userId == request.auth.uid
        && request.resource.data.city is string
        && request.resource.data.street is string
        && request.resource.data.building is string;
      allow update, delete: if signedIn() && resource.data.userId == request.auth.uid;
    }
    match /reviews/{reviewId} {
      allow read: if resource.data.isPublished == true;
      allow create: if signedIn()
        && request.resource.data.userId == request.auth.uid
        && request.resource.data.name is string
        && request.resource.data.text is string
        && request.resource.data.text.size() >= 5
        && request.resource.data.text.size() <= 1000
        && request.resource.data.rating is int
        && request.resource.data.rating >= 1
        && request.resource.data.rating <= 5
        && request.resource.data.isPublished == true;
      allow update, delete: if signedIn() && resource.data.userId == request.auth.uid;
    }
    match /orders/{orderId} {
      allow read: if signedIn() && resource.data.userId == request.auth.uid;
      allow create: if signedIn()
        && request.resource.data.userId == request.auth.uid
        && request.resource.data.customer is map
        && request.resource.data.deliveryAddress is map
        && request.resource.data.total is number
        && request.resource.data.total >= 0;
      allow update, delete: if false;
    }
    match /order_items/{itemId} {
      allow read: if signedIn()
        && exists(/databases/$(database)/documents/orders/$(resource.data.orderId))
        && get(/databases/$(database)/documents/orders/$(resource.data.orderId)).data.userId == request.auth.uid;
      allow create: if signedIn()
        && request.resource.data.orderId is string
        && getAfter(/databases/$(database)/documents/orders/$(request.resource.data.orderId)).data.userId == request.auth.uid;
      allow update, delete: if false;
    }
  }
}
```

## Ограничения и безопасность

- В учебном варианте заказ оформляет авторизованный пользователь.
- Онлайн-оплата не подключена. Выбор способа оплаты означает оплату при получении.
- Firestore transaction повторно читает цены блюд и рассчитывает суммы на момент заказа. Для реального сервиса расчёт и применение промокодов всё равно следует перенести на доверенный backend/Cloud Functions, а правила доступа — проверить отдельно.
- Существующие старые документы с числовыми `dishId` или `orderId` могут отличаться от новых строковых идентификаторов документов Firestore.
