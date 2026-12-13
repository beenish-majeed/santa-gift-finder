# Santa's Workshop setup

1. Install dependencies:

   ```sh
   npm install
   ```

2. Copy the example environment file:

   ```sh
   copy .env.example .env.local
   ```

3. In Firebase Console, create or select a project and register a web app.

4. Add the web app configuration values to `.env.local`.

5. Enable Firebase AI Logic with the Gemini Developer API.

6. In App Check, register the web app with reCAPTCHA v3.

7. Add the reCAPTCHA v3 site key to `.env.local`.

8. Run the app on localhost. When the App Check debug token appears in the browser console, register that token in Firebase Console under App Check debug tokens.

9. Build the app:

   ```sh
   npm run build
   ```

10. Sign in to Firebase and select the project:

    ```sh
    firebase login
    firebase use --add
    ```

11. Deploy the `dist` folder:

    ```sh
    firebase deploy --only hosting
    ```
