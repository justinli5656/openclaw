import { html } from "lit";
import { t } from "../../i18n/index.ts";
import type { AppViewState } from "../app-view-state.ts";
import { icons } from "../icons.ts";
import { normalizeBasePath } from "../navigation.ts";
import { agentLogoUrl } from "./agents-utils.ts";

export function renderLoginGate(state: AppViewState) {
  const basePath = normalizeBasePath(state.basePath ?? "");
  const faviconSrc = agentLogoUrl(basePath);
  const localGatewayUrl = "ws://127.0.0.1:4000";
  const usingPasswordMode = state.loginAuthMode === "password";
  const activeSecret = usingPasswordMode ? state.password : state.settings.token;
  const hasGatewayUrl = state.settings.gatewayUrl.trim().length > 0;
  const hasSecret = activeSecret.trim().length > 0;

  return html`
    <div class="login-gate login-gate--board">
      <div class="login-gate__ambient" aria-hidden="true">
        <div class="login-gate__ambient-orb login-gate__ambient-orb--one"></div>
        <div class="login-gate__ambient-orb login-gate__ambient-orb--two"></div>
        <div class="login-gate__ambient-grid"></div>
      </div>

      <div class="login-gate__shell login-gate__shell--board">
        <section class="login-gate__page">
          <header class="login-gate__masthead">
            <div class="login-gate__eyebrow">Control UI</div>
            <div class="login-gate__brand-row login-gate__brand-row--board">
              <img class="login-gate__logo login-gate__logo--board" src=${faviconSrc} alt="OpenClaw" />
              <div>
                <div class="login-gate__title login-gate__title--board">OpenClaw</div>
                <div class="login-gate__sub login-gate__sub--board">Gateway configuration</div>
              </div>
            </div>
            <h1 class="login-gate__headline login-gate__headline--board">Connect to your gateway</h1>
            <p class="login-gate__summary login-gate__summary--board">
              Configure the gateway address, choose token or password authentication, and enter the
              control workspace from this browser.
            </p>
            <div class="login-gate__status-strip">
              <span class="login-gate__status-item ${hasGatewayUrl ? "is-ready" : ""}">Gateway</span>
              <span class="login-gate__status-item ${hasSecret ? "is-ready" : ""}">
                ${usingPasswordMode ? "Password" : "Token"}
              </span>
            </div>
          </header>

          <div class="login-gate__board-body">
            <section class="login-gate__board-section">
              <div class="login-gate__section-head">
                <div class="login-gate__section-kicker">Connection</div>
                <div class="login-gate__section-title">Gateway address</div>
              </div>
              <label class="field login-gate__field">
                <span>WebSocket URL</span>
                <input
                  .value=${state.settings.gatewayUrl}
                  @input=${(e: Event) => {
                    const value = (e.target as HTMLInputElement).value;
                    state.applySettings({ ...state.settings, gatewayUrl: value });
                  }}
                  placeholder=${localGatewayUrl}
                  @keydown=${(e: KeyboardEvent) => {
                    if (e.key === "Enter") {
                      state.handleLoginConnect();
                    }
                  }}
                />
                <div class="login-gate__field-note">Local default: ${localGatewayUrl}</div>
              </label>
            </section>

            <section class="login-gate__board-section login-gate__board-section--auth">
              <div class="login-gate__section-head">
                <div class="login-gate__section-kicker">Authentication</div>
                <div class="login-gate__section-title">How this browser should sign in</div>
              </div>
              <div class="login-gate__auth-grid">
                <label class="field login-gate__field">
                  <span>Auth mode</span>
                  <select
                    .value=${state.loginAuthMode}
                    @change=${(e: Event) =>
                      state.setLoginAuthMode((e.target as HTMLSelectElement).value as "token" | "password")}
                  >
                    <option value="token">Token</option>
                    <option value="password">Password</option>
                  </select>
                </label>

                <label class="field login-gate__field">
                  <span>${usingPasswordMode ? "Password" : "Access token"}</span>
                  <div class="login-gate__secret-row">
                    <input
                      type=${
                        usingPasswordMode
                          ? state.loginShowGatewayPassword
                            ? "text"
                            : "password"
                          : state.loginShowGatewayToken
                            ? "text"
                            : "password"
                      }
                      autocomplete="off"
                      spellcheck="false"
                      .value=${activeSecret}
                      @input=${(e: Event) => {
                        const value = (e.target as HTMLInputElement).value;
                        if (usingPasswordMode) {
                          state.setPassword(value);
                        } else {
                          state.applySettings({ ...state.settings, token: value });
                        }
                      }}
                      placeholder=${usingPasswordMode ? t("login.passwordPlaceholder") : "OPENCLAW_GATEWAY_TOKEN"}
                      @keydown=${(e: KeyboardEvent) => {
                        if (e.key === "Enter") {
                          state.handleLoginConnect();
                        }
                      }}
                    />
                    <button
                      type="button"
                      class="btn btn--icon ${
                        usingPasswordMode
                          ? state.loginShowGatewayPassword
                            ? "active"
                            : ""
                          : state.loginShowGatewayToken
                            ? "active"
                            : ""
                      }"
                      title=${
                        usingPasswordMode
                          ? state.loginShowGatewayPassword
                            ? "Hide password"
                            : "Show password"
                          : state.loginShowGatewayToken
                            ? "Hide token"
                            : "Show token"
                      }
                      aria-label="Toggle secret visibility"
                      aria-pressed=${usingPasswordMode ? state.loginShowGatewayPassword : state.loginShowGatewayToken}
                      @click=${() => {
                        if (usingPasswordMode) {
                          state.loginShowGatewayPassword = !state.loginShowGatewayPassword;
                        } else {
                          state.loginShowGatewayToken = !state.loginShowGatewayToken;
                        }
                      }}
                    >
                      ${
                        usingPasswordMode
                          ? state.loginShowGatewayPassword
                            ? icons.eye
                            : icons.eyeOff
                          : state.loginShowGatewayToken
                            ? icons.eye
                            : icons.eyeOff
                      }
                    </button>
                  </div>
                  <div class="login-gate__field-note">
                    ${usingPasswordMode
                      ? "Use password mode when the gateway is configured with a shared password."
                      : "Use token mode when the gateway expects OPENCLAW_GATEWAY_TOKEN."}
                  </div>
                </label>
              </div>
            </section>

            <section class="login-gate__board-section login-gate__board-section--action">
              <div class="login-gate__action-row">
                <div class="login-gate__action-copy">
                  <div class="login-gate__section-kicker">Access</div>
                  <div class="login-gate__section-title">Open the control workspace</div>
                </div>
                <button class="btn primary login-gate__connect login-gate__connect--board" @click=${() => state.handleLoginConnect()}>
                  ${t("common.connect")}
                </button>
              </div>
            </section>
          </div>

          ${
            state.lastError
              ? html`<div class="callout danger login-gate__error">
                  <div>${state.lastError}</div>
                </div>`
              : ""
          }
        </section>
      </div>
    </div>
  `;
}
