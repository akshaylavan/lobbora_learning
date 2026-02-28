# Environment Variables Required

Below are the exact environment variables used in the project. Note this file was created to keep track of these values.

## File: `backend/.env`

Create a `.env` file inside the `backend` directory with the following variables:

```env
GOOGLE_CLIENT_ID=your_google_client_id_here
GOOGLE_CLIENT_SECRET=your_google_client_secret_here
SESSION_SECRET=mySecretKeyForLearningOS
PORT=5000
GEMINI_API_KEY=your_gemini_api_key_here
```

## Note
These values are needed for Google OAuth, Gemini API integrations, Session management, and running the server on the correct port. Ensure they are placed in `backend/.env`.
