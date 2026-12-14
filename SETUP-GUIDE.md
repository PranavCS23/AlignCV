# AlignCV — local setup

## 1. Get an AI API key

For the easiest first test, use Gemini:

1. Open Google AI Studio: https://aistudio.google.com/app/apikey
2. Sign in and create an API key.
3. Copy the key once and keep it private.
4. Check the current model catalogue and choose a model available to your account. Copy its exact model ID.

You can use another supported provider instead. Set `AI_PROVIDER` to `groq`, `openrouter`, `sambanova` or `together`, then create the key in that provider's dashboard and use one of its currently available model IDs. Free quotas and terms can change, so check the provider's current dashboard.

## 2. Install the project

1. Download and extract the AlignCV ZIP.
2. Open Terminal.
3. Move into the extracted project folder. For example:

```bash
cd ~/Downloads/aligncv-poc
```

4. Confirm Node.js and npm are installed:

```bash
node -v
npm -v
```

Use Node.js 20 or newer.

5. Install dependencies:

```bash
npm install
```

## 3. Add your API key

Create your local environment file:

```bash
cp .env.example .env.local
```

Open `.env.local` in your editor and fill in these values:

```env
AI_PROVIDER=gemini
AI_API_KEY=paste_your_key_here
AI_MODEL=paste_the_exact_model_id_here
ALIGNCV_CREDIT_SECRET=replace_with_a_long_random_secret
```

Do not add `NEXT_PUBLIC_` to the API key name. Do not share `.env.local`, commit it to Git, or paste the key into frontend code. The `.gitignore` excludes local environment files.

## 4. Run AlignCV

```bash
npm run dev
```

Open http://localhost:3000 in your browser. You should see the AlignCV interface and a 10-credit free testing balance.

## 5. Try the three modes

- Humanize only: 1 credit.
- Align to job description: 1 credit.
- Full experience: 3 credits.

A credit is charged only when the AI request returns a valid result. If the provider call fails, the balance is not reduced.

## 6. Stop and restart

Press `Ctrl + C` in Terminal to stop the server. Run `npm run dev` again to restart it.

For a production build check, run:

```bash
npm run build
```

## Testing notes

The free allowance is a signed browser cookie for local testing. Clearing site cookies resets it. It is not a production user-account quota. Before public launch, use Supabase Auth and an atomic database-backed credit ledger, plus rate limiting and abuse protection.

Resume text is sent to the AI provider you configure for processing. Review that provider's current data-use and retention terms before testing with personal resumes.
