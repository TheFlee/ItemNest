import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";

/** The same address as in index.html. */
const GOOGLE_SCRIPT_URL = "https://accounts.google.com/gsi/client";

const MAX_BUTTON_WIDTH = 360;

interface GoogleLoginButtonProps {
  text?: "signin_with" | "signup_with" | "continue_with";
  isDisabled?: boolean;
  onCredential: (credential: string) => void | Promise<void>;
}

export default function GoogleLoginButton({
  text = "continue_with",
  isDisabled = false,
  onCredential,
}: GoogleLoginButtonProps) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  // Google keeps the first callback it gets, while the page passes a new one on every render.
  const onCredentialRef = useRef(onCredential);
  useEffect(() => {
    onCredentialRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !clientId) return;

    function showButton() {
      if (!container || !window.google) return;

      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response) => {
          if (response.credential) await onCredentialRef.current(response.credential);
        },
        auto_select: false,
        cancel_on_tap_outside: true,
        ux_mode: "popup",
      });

      window.google.accounts.id.renderButton(container, {
        theme: "outline",
        size: "large",
        text,
        shape: "pill",
        width: Math.min(MAX_BUTTON_WIDTH, container.clientWidth || MAX_BUTTON_WIDTH),
      });
    }

    // The script loads on its own and can arrive after this page.
    const script = window.google ? null : document.querySelector(`script[src="${GOOGLE_SCRIPT_URL}"]`);
    if (script) script.addEventListener("load", showButton);
    else showButton();

    return () => {
      script?.removeEventListener("load", showButton);
      container.innerHTML = "";
    };
  }, [clientId, text]);

  if (!clientId) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
        {t("auth.googleNotConfigured")}
      </div>
    );
  }

  return (
    <div inert={isDisabled} className={isDisabled ? "opacity-60" : ""}>
      <div ref={containerRef} className="flex min-h-11 justify-center" />
    </div>
  );
}