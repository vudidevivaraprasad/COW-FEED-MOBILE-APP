# Field & Herd Android App

React Native with Expo, using the Angular application's forest-green/lime palette, DM Sans, DM Serif Display, branding, and bundled cattle photograph. It uses the shared backend API for catalog images, stock, orders, and admin operations.

The Android launcher icon uses the supplied Field & Herd cow-and-fence logo in `assets/icon.png` and `assets/adaptive-icon.png`.

## Included

- Public catalog with package sizes, INR prices, stock-limited quantity controls, product image galleries, refresh, loading, error, and empty states.
- Delivery checkout with Indian mobile-number validation and a selectable saved-order reference.
- Backend-authoritative order prices and totals. No payment collection or inventory tracking.
- Order email through `POST /orders/{id}/email-fallback` only. No direct EmailJS request or EmailJS credentials in the mobile app.
- Cognito admin sign-in, temporary-password replacement, password reset, and verification-code challenges.
- Admin pending/delivered orders, pagination, customer phone links, and stock-aware delivery updates.
- Product creation, editing, package stock maintenance, image upload (up to two photos), and activation/deactivation.
- Up to two product images per product, with a generic product-art fallback when no photos are set. Stock is checked at order placement and deducted when the admin marks an order delivered.

## Organization-Managed Machines

No additional installation is required to read or edit this source. Do not install Android Studio, an SDK, an emulator, Expo Go, a CLI, or npm dependencies on a machine where organizational policy prohibits it.

The initial implementation installed project-local dependencies in `mobile/node_modules` before this restriction was communicated. No system-wide software was installed. Dependency installation was stopped after the restriction was communicated. The preview server has been stopped.

To obtain an installable Android app, ask your organization's approved build team to build this project on an authorized machine or CI runner. Expo EAS is an optional cloud build service, but use it only if your organization explicitly permits uploading this repository and its assets to Expo. No source was uploaded during implementation. Installing or distributing the resulting APK on a managed device also requires organizational approval.

The verified JavaScript bundle in `dist` is **not an APK**. A native Android build and device validation are still required. No Android emulator or device test was run, and the browser preview was not verified.

## Backend Configuration

[src/config.ts](src/config.ts) defaults to the same public API URL and Cognito pool/client IDs as the Angular frontend. To target a different deployment, change those values or set the variables listed in [.env.example](.env.example) in the approved build environment:

| Variable | Value |
| --- | --- |
| `EXPO_PUBLIC_API_URL` | Complete SAM `ApiUrl` output, without an endpoint suffix. |
| `EXPO_PUBLIC_COGNITO_USER_POOL_ID` | SAM `UserPoolId` output. |
| `EXPO_PUBLIC_COGNITO_CLIENT_ID` | SAM `UserPoolClientId` output. |

These are public identifiers embedded in the app, not secrets. Never include AWS keys, admin passwords, or EmailJS private keys. Environment changes require a new bundle/build.

Admin requests use Cognito **access tokens** with `Authorization: Bearer ...`. Amplify uses SRP, matching the existing Cognito client. Tokens persist using device storage and the app keeps the admin signed in for up to seven days; after that, it signs out and requires a fresh login. Tokens are refreshed during the active session. There is no public registration. Accounts must be created by your Cognito administrator. MFA enrollment/selection flows beyond a direct verification-code challenge are not implemented.

## Email Setup

The app first saves an order with `POST /orders`, displays the saved reference and server total, then calls `POST /orders/{id}/email-fallback`. This endpoint name is retained for compatibility; mobile uses it as its primary email path.

Configure the backend's EmailJS service, template, public key, and Secrets Manager private-key secret using the root [setup guide](../SETUP.md). EmailJS must permit backend/server requests, and the template must use a fixed store recipient. No backend changes are required for native Android requests. Native requests are not subject to browser CORS; browser preview requests may require their origin to be allowed separately.

If email fails, the receipt remains visible with a warning not to place the order again. There are no automatic order retries or automatic email retries. If the order request itself loses its response, the app warns that the order may already exist; contact the store before retrying. The existing backend has no order-creation idempotency endpoint.

## Commands for an Approved Build Environment Only

Do not run the installation/build commands below on a restricted workstation. Use an organization-approved Node 22 LTS/npm toolchain and the committed dependency lockfile.

From this `mobile` directory:

```powershell
npm ci
npm test
npm run typecheck
```

For native development, on an authorized machine with an approved Android SDK/JDK/device setup:

```powershell
npm run android
```

For optional browser development:

```powershell
npm run web
```

Do not submit orders against production merely to test the UI. Use a test backend or mocked responses. Product-image upload and browser preview require a backend deployment with the product image bucket configured.

For an approved Expo EAS build environment with EAS CLI already provisioned, authenticate directly with the service and configure an Expo project there, then use:

```powershell
eas build:configure
npm run build:apk
```

The `preview` profile in [eas.json](eas.json) produces an internally distributed APK. `npm run build:android` uses the production profile to produce an AAB for Google Play. Review/change the Android application ID `com.fieldandherd.feedorders` in [app.json](app.json) before the first published release. Signing credentials and Expo access tokens belong in the approved build service's secret store, never in source control or chat. EAS build commands upload project source to Expo; do not run them without approval.

## Verification Performed

- Eight mocked API/validation tests passed, including bearer headers, pagination cursors, server totals, backend-only email, email failure after a saved order, and uncertain submission behavior.
- Strict TypeScript compilation passed for all screens and services.
- Expo production export for Android passed with Hermes bytecode, local image, and fonts bundled.
- No live orders were submitted, product records changed, admin sign-ins attempted, or emails sent during validation.
- APK compilation, native device interaction, and visual/browser validation remain for an approved environment.

The bundled cattle photograph is the same public-domain Keith Weller / USDA Agricultural Research Service image used by the frontend: https://commons.wikimedia.org/wiki/File:Cow_female_black_white.jpg.