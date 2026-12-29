import { useEffect, useState, type FormEvent } from "react";

export type Credentials = { Name: string; Password: string };
export type InitialAccounts = Credentials & {
  PartnerName: string;
  PartnerPassword: string;
};

type Props = {
  setupAvailable: boolean;
  setupError: boolean;
  onLogin: (credentials: Credentials) => Promise<void>;
  onSetup: (accounts: InitialAccounts) => Promise<string | undefined>;
};

export function AccountAccess({
  setupAvailable,
  setupError,
  onLogin,
  onSetup,
}: Props) {
  const [mode, setMode] = useState<"login" | "setup">("login");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!setupAvailable && mode === "setup") {
      setMode("login");
      setMessage("De eerste instelling is niet meer beschikbaar. Meld je aan.");
    }
  }, [mode, setupAvailable]);

  function submitSetup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const password = String(fields.get("Password") ?? "");
    const confirmation = String(fields.get("ConfirmPassword") ?? "");
    const partnerPassword = String(fields.get("PartnerPassword") ?? "");
    const partnerConfirmation = String(
      fields.get("ConfirmPartnerPassword") ?? "",
    );
    if (password !== confirmation || partnerPassword !== partnerConfirmation) {
      setMessage("De wachtwoordbevestiging komt niet overeen.");
      return;
    }

    const accounts: InitialAccounts = {
      Name: String(fields.get("Name") ?? "").trim(),
      Password: password,
      PartnerName: String(fields.get("PartnerName") ?? "").trim(),
      PartnerPassword: partnerPassword,
    };
    setBusy(true);
    setMessage("");
    void onSetup(accounts)
      .then((error) => {
        if (error) {
          setMessage(error);
          return;
        }
        setMode("login");
        setMessage("Accounts aangemaakt. Je kunt nu aanmelden.");
      })
      .catch(() => {
        setMessage("Instellen mislukt. Controleer de verbinding en probeer opnieuw.");
      })
      .finally(() => setBusy(false));
  }

  if (mode === "setup" && setupAvailable) {
    return (
      <form onSubmit={submitSetup}>
        <h1>Ons huis instellen</h1>
        <p>
          Maak de twee bewonersaccounts aan. Kies voor ieder account een eigen
          wachtwoord van minimaal 14 tekens.
        </p>
        <label>
          Naam eerste bewoner
          <input name="Name" autoComplete="name" maxLength={48} required />
        </label>
        <label>
          Wachtwoord eerste bewoner
          <input
            name="Password"
            type="password"
            autoComplete="new-password"
            minLength={14}
            maxLength={256}
            required
          />
        </label>
        <label>
          Herhaal wachtwoord eerste bewoner
          <input
            name="ConfirmPassword"
            type="password"
            autoComplete="new-password"
            minLength={14}
            maxLength={256}
            required
          />
        </label>
        <label>
          Naam tweede bewoner
          <input name="PartnerName" autoComplete="name" maxLength={48} required />
        </label>
        <label>
          Wachtwoord tweede bewoner
          <input
            name="PartnerPassword"
            type="password"
            autoComplete="new-password"
            minLength={14}
            maxLength={256}
            required
          />
        </label>
        <label>
          Herhaal wachtwoord tweede bewoner
          <input
            name="ConfirmPartnerPassword"
            type="password"
            autoComplete="new-password"
            minLength={14}
            maxLength={256}
            required
          />
        </label>
        {message && <p role="alert">{message}</p>}
        <button disabled={busy}>
          {busy ? "Accounts aanmaken…" : "Beide accounts aanmaken"}
        </button>
        <button type="button" onClick={() => setMode("login")}>
          Terug naar aanmelden
        </button>
      </form>
    );
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        void onLogin({
          Name: String(fields.get("Name") ?? ""),
          Password: String(fields.get("Password") ?? ""),
        });
      }}
    >
      <h1>Welkom thuis</h1>
      <label>
        Naam
        <input name="Name" autoComplete="username" required />
      </label>
      <label>
        Wachtwoord
        <input
          name="Password"
          type="password"
          autoComplete="current-password"
          required
        />
      </label>
      {message && <p role="status">{message}</p>}
      <button>Aanmelden</button>
      {setupAvailable ? (
        <p>
          Nog niet ingesteld?{" "}
          <button type="button" onClick={() => setMode("setup")}>
            Bewonersaccounts aanmaken
          </button>
        </p>
      ) : (
        <p>
          Geen account? Vraag de beheerder om toegang.
          {setupError && " De status van de eerste instelling kon niet worden opgehaald."}
        </p>
      )}
    </form>
  );
}
