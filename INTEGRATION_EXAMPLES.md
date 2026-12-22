# Local API examples

## Health
```http
GET http://localhost:5000/api/health
GET http://localhost:5000/api/health/ai
```

## Create an account
```http
POST http://localhost:5000/api/auth/signup
Content-Type: application/json

{"name":"Example Student","email":"student@example.com","password":"change-this-password"}
```

## Login
```http
POST http://localhost:5000/api/auth/login
Content-Type: application/json

{"email":"student@example.com","password":"change-this-password"}
```

Use the returned token as `Authorization: Bearer <token>` for protected endpoints. The React API client adds this header automatically.
