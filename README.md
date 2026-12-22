# CashPay

**Social Internet Money.** Send, receive and manage digital dollars as easily as using the social internet.

CashPay is a stablecoin payments app that runs on **Arc mainnet** by default, with **Tempo mainnet** also supported. You can pay a **@username**, an **email address**, an **X handle** or a **wallet address**. The person you pay does not need a wallet or any crypto knowledge: they sign in, a wallet is created for them, and the money is theirs. If nobody claims a payment within 15 days, it returns to the sender. Recipients do not need an existing CashPay account, so it works for both web2 and web3 users.

- Live app: https://www.cashpayt.xyz
- X: [@CashPay_](https://x.com/CashPay_)
- Security policy: [SECURITY.md](SECURITY.md)


**Status:** Live. Arc Mainnet is the default network and Tempo Mainnet is also supported. The core flows (send, email and X claims, refunds and Bulk Send) have been tested manually by the author with small real amounts. Development and continuous improvements are ongoing.

## The problem

Paying someone online still means asking for bank details or a long wallet address, and if the other person has never used crypto, you cannot pay them at all. CashPay lets you pay an identity people already have (a username, an email, an X handle) and handles wallet creation, claiming and refunds for you.

## Features

- **Simple sign-in** with Google, email or X. Privy provides an embedded wallet automatically. External wallet login is intentionally not part of the current login experience. Users can still receive from and send to any wallet address.
- **Send money** to a @username, email, X handle or wallet address, with an optional message and a Max button.
- **Stablecoins:** USDC on Arc, and USDT, USDC.e, OUSD and pathUSD (TIP-20) on Tempo, all with 6 decimals. The sender chooses which one to use.
- **Pay people who are not on CashPay yet.** The payment goes to a one-time escrow wallet. The recipient opens a claim link, signs in with the email or X account the payment was sent to, and the money is sent to their new wallet. If it is not claimed within 15 days, it can be returned to the sender.
- **X accounts linked to CashPay** receive tips for their handle directly in their wallet, with no claim step.
- **Bulk Send:** up to 20 recipients (wallets, emails, X handles, usernames) in one transaction with one signature and one network fee (batched calls on Tempo, Multicall3From on Arc), with a note for each recipient. Each recipient is validated before sending.
- **Tips** for CashPay users and X handles, with a shareable card in the design of the network the payment was made on.
- **Scan to Pay and Receive QR codes:** scan a CashPay or wallet QR code with the camera, or upload a screenshot of one, and the Send form is filled in for you. Nothing is sent until you confirm. Your own QR code (profile link or wallet address) is on the Receive page.
- **Wallet page** with balances per stablecoin and your receive address. Deposits sent from other wallets appear in the history on Tempo; listing them on Arc is not implemented yet.
- **Transactions and receipts**, notifications, profile with photo and linked accounts, and six languages (English, Chinese, French, Arabic, Hindi, Hausa).
- **Optional fingerprint lock (passkey):** asks for the fingerprint, face or screen lock when the app is opened and before payments.

## Wallet experience

CashPay is designed to make digital money accessible to everyone, including people who have never used a crypto wallet.

Instead of requiring users to connect an external wallet, CashPay provides an embedded wallet experience powered by Privy. Users sign in through supported authentication methods, and their wallet is created through Privy.

This approach supports CashPay's simple onboarding experience and integrated features such as Bulk Send, which relies on the embedded-wallet infrastructure. Users can still send money to external wallet addresses and receive money from other wallets.

The goal is simple: make sending and receiving digital money feel as easy as using the social internet.

## Networks

CashPay is network-aware. Arc Mainnet is the default network and Tempo Mainnet is optional. The selected network is remembered in the browser, and every payment is stored with the network it was made on.

### Arc mainnet (default)

- Chain: Arc mainnet, chain id 5042. Default RPC: https://rpc.mainnet.arc.io. Explorer: https://explorer.arc.io.
- USDC is the gas token. The USDC ERC-20 interface (6 decimals) is at 0x3600000000000000000000000000000000000000. The native balance uses 18 decimals, and both share one balance.
- Payments are standard ERC-20 transfers sent from the user's Privy wallet. The server verifies the receipt and the Transfer log before a payment is marked CONFIRMED.
- Supported on Arc: sending to a username, wallet address, email or X handle (with claim links and a 15-day refund), Bulk Send in one transaction through Arc's Multicall3From, balances, dashboard and activity.
- Bulk Send calls Multicall3From.aggregate3 with allowFailure set to false, so either every transfer in the batch succeeds or none does. Each leg is then verified from the receipt.
- Not implemented on Arc yet: listing deposits sent from other wallets in the history.

### Tempo mainnet (optional)

- Chain: Tempo mainnet, chain id 4217. Default RPC: https://rpc.tempo.xyz. Explorer: https://explore.mainnet.tempo.xyz.
- Payments are Tempo transactions (type 118) whose network fee is paid in the stablecoin being sent, so users do not need a separate gas token.
- Bulk Send uses several token transfers batched into one Tempo transaction.
- Token configuration is kept in `lib/tokens.ts`. Amounts use 6 decimals.

## How it works

    Registered user, or an X account linked to a CashPay wallet
        -> the sender signs one transfer -> the funds go straight to that wallet

    Email or X handle that is not on CashPay
        -> the funds go to a one-time escrow wallet (a Privy server wallet)
        -> the recipient signs in (email, Google or X) and the server checks the identity
        -> the escrow sends the funds to the recipient's new wallet

    Not claimed within 15 days
        -> the escrow returns the funds to the sender (daily cron, or the sender's
           "Return money to my wallet" button)

## Transaction verification

The browser is never trusted to say a payment succeeded. After a payment is sent, the server reads the transaction receipt from the RPC of the network the payment was made on and checks the token Transfer logs (token contract, sender, recipient and amount). Only then is the payment marked `CONFIRMED`. Statuses are `SUBMITTED`, `CONFIRMED`, `FAILED` and `MISMATCH`. On Arc the check uses the Transfer log emitted by the USDC contract (6 decimals). Payments are unique by (network, transaction hash, leg), so the same transaction cannot be recorded twice. Claims and refunds are verified from their receipts in the same way before they are marked as done.

## Security

**Implemented**
- API routes that act on a user's account verify the Privy access token on the server. The few public routes (avatar and share-card images, username availability) return only non-sensitive data.
- Inputs are validated with Zod and database queries are parameterized.
- Atomic database locks (`CLAIMING`, `REFUNDING`) prevent double claims and double refunds.
- Claims require an identity verified by Privy (X account or email) that matches the recipient. Expired payments cannot be claimed.
- Each unclaimed payment has its own escrow wallet. Refunds go only to the sender's wallet, after expiry. The daily refund cron is protected by `CRON_SECRET`.
- Secrets are kept in environment variables.
- Email content is escaped, and profile photos are re-encoded to JPEG and validated on the server.
- Optional fingerprint lock using WebAuthn, verified on the server.

**Not independently audited.** See [SECURITY.md](SECURITY.md) to report a vulnerability.

## Verification status

**Tested manually on Arc and Tempo mainnet by the author, with small real amounts**
- Sending payments and Bulk Send on both networks.
- Email and X claims, and unclaimed payments returned to the sender after expiry, on both networks.
- Deposits from other wallets showing in the wallet history (Tempo only).

**Implemented, not independently audited**
- Claim authorization for email and X payments, escrow handling, and the fingerprint lock.

**Planned**
- Automated test suite and continuous integration.
- WhatsApp and Telegram integration: send, receive and manage stablecoin payments inside the messaging apps people already use.
- Reconciliation job for interrupted sessions (see limitations).
- Wallet policies for the escrow wallets, and evaluation of an on-chain claim escrow contract.
- External security review.
- Cash out to local bank accounts in many countries and local currencies (Naira and more), through licensed partners.

## Trust model and known limitations

- **Escrow is controlled by the server.** Unclaimed payments sit in Privy server wallets controlled with `PRIVY_APP_SECRET`, so the secret must be protected. Exposure is limited in time by the 15 day expiry. An on-chain escrow is being evaluated.
- **No external audit yet**, and no automated test suite yet.
- **Recording:** a payment is recorded right after it is broadcast. If a session is interrupted in between, the transfer can exist on-chain without a record. A reconciliation job is planned.
- **Rate limiting** is minimal (new escrows are capped per user per day).
- **Share links are public by design.** Claim pages, payment share pages (`/s/<id>`) and their card images can be read by anyone who has the payment's unguessable link, and show the amount, the sender's username and the message.
- The **fingerprint confirmation** is enforced by the app, not by the wallet.
- Emails sent through Gmail SMTP can land in spam. Resend with a custom domain is supported and recommended.
- Email payments sent before escrow was introduced were delivered to pre-generated wallets and have no expiry.

## Tech stack

- Next.js 15 (App Router), React 19, TypeScript
- Privy v3 (embedded wallets, login, server wallets through `@privy-io/node`)
- Arc mainnet (chain id 5042), Tempo mainnet (chain id 4217) and viem
- QR codes: qrcode (generation) and jsQR (decoding fallback)
- Neon (serverless PostgreSQL)
- Nodemailer (Gmail SMTP) or Resend for emails
- Vercel (hosting and cron)

## Run it yourself

1. Create a Privy app and configure the supported Google, Email and X authentication methods. Add your application domain to the allowed origins. Do not enable external wallet login for this setup.
2. Create a Neon database and run the SQL below.
3. Set the environment variables and deploy to Vercel (the daily refund cron is in `vercel.json`), or run `npm install && npm run dev`.

### Environment variables

    NEXT_PUBLIC_PRIVY_APP_ID       Privy app id (public)
    PRIVY_APP_SECRET               Privy app secret (secret)
    DATABASE_URL                   Neon connection string (secret)
    CRON_SECRET                    random string that protects the refund cron (secret)
    GMAIL_USER                     Gmail address used to send emails
    GMAIL_APP_PASSWORD             Gmail app password (secret)
    RESEND_API_KEY                 optional, own-domain email (secret)
    EMAIL_FROM                     optional, sender used with Resend
    APP_URL                        optional, base URL used in emails
    CLAIM_FEE_RESERVE              optional, fee reserve kept on Tempo claims and refunds (default 0.02)
    ARC_CLAIM_FEE_RESERVE          optional, fee reserve kept on Arc claims and refunds (default 0.01)
    ARC_RPC_URL, ARC_EXPLORER_URL  optional, override the Arc RPC and explorer
    TEMPO_RPC_URL, TEMPO_EXPLORER_URL  optional, override the Tempo RPC and explorer
    NEXT_PUBLIC_ARC_ESCROW         optional, set to 0 to switch off email and X payments on Arc
    NEXT_PUBLIC_CLAIM_DAYS         optional, days shown in the app (default 15, keep in sync with the SQL trigger)
    NEXT_PUBLIC_SITE_URL           optional, default https://www.cashpayt.xyz
    NEXT_PUBLIC_REQUIRE_PASSKEY    optional, makes the fingerprint lock mandatory
    NEXT_PUBLIC_LOCK_AFTER_SECONDS optional, seconds in the background before the app locks (default 15)

### Database schema

    create table users (
      id text primary key,
      email text,
      username text not null unique,
      display_name text not null,
      avatar_url text,
      bio text,
      wallet_address text,
      status text not null default 'active',
      x_id text,
      x_username text,
      notifications_read_at timestamptz,
      created_at timestamptz not null default now()
    );
    create unique index users_username_lower on users (lower(username));
    create unique index users_x_id_unique on users (x_id) where x_id is not null;

    create table escrows (
      id uuid primary key default gen_random_uuid(),
      created_by text not null references users(id),
      handle text not null,
      wallet_id text not null,
      address text not null,
      email text,
      x_id text,
      x_name text,
      x_avatar text,
      created_at timestamptz not null default now()
    );

    create table payments (
      id uuid primary key default gen_random_uuid(),
      sender_id text not null references users(id),
      recipient_user_id text references users(id),
      recipient_address text not null,
      recipient_email text,
      recipient_x text,
      escrow_id uuid references escrows(id),
      token text not null,
      amount numeric(20,6) not null,
      memo text,
      status text not null default 'SUBMITTED',
      tx_hash text not null,
      leg int not null default 0,
      emailed boolean not null default false,
      note text,
      claim_status text,
      claim_tx text,
      claim_amount numeric(20,6),
      claimed_by text,
      claimed_at timestamptz,
      expires_at timestamptz,
      refund_tx text,
      refund_amount numeric(20,6),
      refunded_at timestamptz,
      created_at timestamptz not null default now(),
      confirmed_at timestamptz,
      network text not null default 'tempo' check (network in ('arc', 'tempo'))
    );
    create unique index payments_network_tx_leg on payments (network, tx_hash, leg);
    create index payments_sender on payments (sender_id, created_at desc);
    create index payments_recipient on payments (recipient_user_id, created_at desc);

    create or replace function cashpay_set_expiry() returns trigger as $$
    begin
      if new.escrow_id is not null and new.expires_at is null then
        new.expires_at := now() + interval '15 days';
      end if;
      return new;
    end;
    $$ language plpgsql;
    create trigger cashpay_set_expiry before insert on payments
      for each row execute function cashpay_set_expiry();

    create table passkeys (
      id text primary key,
      user_id text not null references users(id),
      public_key text not null,
      counter bigint not null default 0,
      transports text,
      label text,
      created_at timestamptz not null default now(),
      last_used_at timestamptz
    );
    create table passkey_challenges (
      id uuid primary key default gen_random_uuid(),
      user_id text not null,
      challenge text not null,
      purpose text not null,
      created_at timestamptz not null default now()
    );

### Upgrading an existing Tempo-only database

    alter table payments add column if not exists network text not null default 'tempo' check (network in ('arc', 'tempo'));
    create unique index if not exists payments_network_tx_leg on payments (network, tx_hash, leg);

Existing payments are marked as Tempo automatically.

## Project structure

    app/
      page.tsx                      landing page
      login/                        sign in
      dashboard/ wallet/ profile/ activity/ settings/   signed-in pages
      send/ send/bulk/ tips/        sending money
      scan/ receive/                QR code payments (Scan to Pay, Receive QR)
      claim/[id]/ batch/[hash]/ s/[id]/   claim links, batch and payment share pages
      u/[username]/                 public profile
      api/                          server routes (payments, claim, refund, cron, notifications, passkey, ...)
    lib/                            db, auth, networks, tokens, Tempo helpers, escrow, refund, email, i18n

## Business Model

CashPay is building a simple and accessible payment layer for the social internet, helping individuals and businesses send and receive digital dollars without the usual complexity of crypto payments.

### Revenue Model

CashPay currently operates without charging users a service fee.

As the platform grows, our planned monetization strategy is to introduce small, transparent service fees on eligible transactions.

Our goal is to keep everyday payments affordable while building a sustainable business model.

### Target Customers

CashPay is designed for five primary user groups:

- **Individuals:** People who want to send and receive digital dollars easily through social identities.
- **Content Creators:** Creators who receive payments, tips, and support from their communities.
- **Freelancers:** Independent workers who need a simple way to receive payments without sharing complicated wallet addresses.
- **Online Communities:** Groups and communities that distribute rewards, contributions, and payments to members.
- **Businesses:** Teams and organizations that need efficient ways to distribute payments to multiple recipients.

### Go-to-Market Strategy

CashPay plans to grow through:

1. **Community Adoption:** Introducing CashPay to online communities and social platforms where digital payments are relevant.
2. **Creator and Freelancer Communities:** Reaching users who regularly receive payments from different people.
3. **Referral Growth:** Encouraging users to invite others through shareable payment and claim links.
4. **Business Adoption:** Introducing Bulk Send to businesses and organizations that need to pay multiple recipients.
5. **Platform Integrations:** Exploring integrations with messaging and social platforms as the product develops.

### Competitive Positioning

CashPay differentiates itself by focusing on social identity-based payments rather than requiring users to manually manage complex wallet addresses.

Its key capabilities include:

- Username and social identity-based payments.
- Embedded wallet onboarding.
- Claim links for recipients who have not registered.
- Multi-recipient Bulk Send.
- Stablecoin payments on Arc and Tempo.

This combination aims to make digital dollar payments more accessible to everyday internet users.

### Long-Term Vision

CashPay aims to become a trusted payment layer for the social internet, making it easier for individuals, creators, freelancers, communities, and businesses to move digital dollars through familiar online identities.

### Current Business Status

CashPay is live, with Arc as the default network and Tempo also supported.

The platform currently does not charge service fees. Monetization through small, transparent transaction fees is a planned future strategy.

Customer acquisition, business partnerships, and revenue generation remain areas for future growth and validation.
