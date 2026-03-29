import { html, nothing } from "lit";
import { t, i18n, SUPPORTED_LOCALES, type Locale, isSupportedLocale } from "../../i18n/index.ts";
import type { EventLogEntry } from "../app-events.ts";
import { buildExternalLinkRel, EXTERNAL_LINK_TARGET } from "../external-link.ts";
import { formatCost, formatRelativeTimestamp, formatDurationHuman, formatTokens } from "../format.ts";
import type { GatewayHelloOk } from "../gateway.ts";
import { icons } from "../icons.ts";
import type { UiSettings } from "../storage.ts";
import type {
  AttentionItem,
  CronJob,
  CronStatus,
  SessionsListResult,
  SessionsUsageResult,
  SkillStatusReport,
} from "../types.ts";
import { isCronSessionKey, resolveSessionDisplayName } from "../app-render.helpers.ts";
import { SLASH_COMMANDS } from "../chat/slash-commands.ts";
import { renderOverviewAttention } from "./overview-attention.ts";
import { renderOverviewCards } from "./overview-cards.ts";
import { renderOverviewEventLog } from "./overview-event-log.ts";
import {
  resolveAuthHintKind,
  shouldShowInsecureContextHint,
  shouldShowPairingHint,
} from "./overview-hints.ts";
import { renderOverviewLogTail } from "./overview-log-tail.ts";

export type OverviewModelOption = {
  value: string;
  label: string;
};

export type OverviewProps = {
  connected: boolean;
  hello: GatewayHelloOk | null;
  settings: UiSettings;
  password: string;
  lastError: string | null;
  lastErrorCode: string | null;
  presenceCount: number;
  sessionsCount: number | null;
  cronEnabled: boolean | null;
  cronNext: number | null;
  lastChannelsRefresh: number | null;
  usageResult: SessionsUsageResult | null;
  sessionsResult: SessionsListResult | null;
  skillsReport: SkillStatusReport | null;
  cronJobs: CronJob[];
  cronStatus: CronStatus | null;
  attentionItems: AttentionItem[];
  eventLog: EventLogEntry[];
  overviewLogLines: string[];
  showGatewayToken: boolean;
  showGatewayPassword: boolean;
  chatDraft: string;
  modelCurrentOverride: string;
  modelDefaultLabel: string;
  modelOptions: OverviewModelOption[];
  modelDisabled: boolean;
  onSettingsChange: (next: UiSettings) => void;
  onPasswordChange: (next: string) => void;
  onSessionKeyChange: (next: string) => void;
  onToggleGatewayTokenVisibility: () => void;
  onToggleGatewayPasswordVisibility: () => void;
  onConnect: () => void;
  onRefresh: () => void;
  onNavigate: (tab: string) => void;
  onRefreshLogs: () => void;
  onChatDraftChange: (next: string) => void;
  onStartChat: () => void;
  onOpenChat: () => void;
  onNewTopic: () => void;
  onOpenSession: (sessionKey: string) => void;
  onQuickCommand: (command: string) => void;
  onSwitchModel: (value: string) => void;
};

const WORKSPACE_SUGGESTIONS = [
  "Summarize my latest topic",
  "Switch me to a stronger model",
  "Open skill configuration",
  "Show this week's usage",
];

const QUICK_COMMAND_NAMES = ["new", "usage", "commands", "agents", "compact", "help"];

function resolveQuickCommands() {
  return QUICK_COMMAND_NAMES.map((name) => SLASH_COMMANDS.find((command) => command.name === name))
    .filter((command): command is (typeof SLASH_COMMANDS)[number] => Boolean(command));
}

function renderWorkspaceHero(props: OverviewProps) {
  const quickCommands = resolveQuickCommands();
  const recentTopics = (props.sessionsResult?.sessions ?? [])
    .filter((session) => !isCronSessionKey(session.key))
    .toSorted((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
    .slice(0, 4);
  const totals = props.usageResult?.totals;
  const totalMessages = props.usageResult?.aggregates?.messages?.total ?? 0;
  const skills = props.skillsReport?.skills ?? [];
  const activeSkills = skills.filter((skill) => !skill.disabled).length;
  const cronFailures = props.cronJobs.filter((job) => job.state?.lastStatus === "error").length;
  const stageStats = [
    {
      label: "Topics",
      value: String(props.sessionsResult?.count ?? 0),
      meta: "Saved conversations",
    },
    {
      label: "Usage",
      value: totals?.totalTokens ? formatTokens(totals.totalTokens) : "0",
      meta: totals?.totalCost ? formatCost(totals.totalCost) : "No spend yet",
    },
    {
      label: "Skills",
      value: `${activeSkills}/${skills.length}`,
      meta: activeSkills > 0 ? "Ready to use" : "Needs setup",
    },
    {
      label: "Scheduled",
      value: String(props.cronJobs.length),
      meta:
        cronFailures > 0
          ? `${cronFailures} need attention`
          : props.cronStatus?.nextWakeAtMs
            ? `Next ${formatRelativeTimestamp(props.cronStatus.nextWakeAtMs)}`
            : "No jobs yet",
    },
  ];

  return html`
    <section class="workspace-stage">
      <div class="workspace-stage__main">
        <div class="workspace-stage__eyebrow">OpenClaw Workspace</div>
        <h2 class="workspace-stage__title">One home for chat, models, skills, and automation.</h2>
        <p class="workspace-stage__copy">
          Treat this as the primary control surface while Feishu stays focused on remote delivery.
          Start a topic, switch the working model, review usage, and jump into the right control
          area without leaving the homepage.
        </p>

        <div class="workspace-stage__stats">
          ${stageStats.map(
            (stat) => html`
              <div class="workspace-stage__stat">
                <span class="workspace-stage__stat-label">${stat.label}</span>
                <span class="workspace-stage__stat-value">${stat.value}</span>
                <span class="workspace-stage__stat-meta">${stat.meta}</span>
              </div>
            `,
          )}
        </div>

        <div class="workspace-stage__composer">
          <div class="workspace-stage__composer-head">
            <div>
              <div class="workspace-stage__composer-label">Start here</div>
              <div class="workspace-stage__composer-title">Open a topic or stage a command</div>
            </div>
            <div class="workspace-stage__composer-meta">${totalMessages} total messages tracked</div>
          </div>
          <textarea
            .value=${props.chatDraft}
            @input=${(e: Event) =>
              props.onChatDraftChange((e.target as HTMLTextAreaElement).value)}
            @keydown=${(e: KeyboardEvent) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                props.onStartChat();
              }
            }}
            placeholder="Ask OpenClaw anything, or stage a command before opening chat..."
            rows="3"
          ></textarea>
          <div class="workspace-stage__composer-actions">
            <button class="btn primary" @click=${props.onStartChat}>Open Chat</button>
            <button class="btn" @click=${props.onNewTopic}>New Topic</button>
            <button class="btn" @click=${props.onOpenChat}>Open Topics</button>
          </div>
        </div>

        <div class="workspace-stage__suggestions">
          ${WORKSPACE_SUGGESTIONS.map(
            (suggestion) => html`
              <button
                class="workspace-chip"
                type="button"
                @click=${() => props.onChatDraftChange(suggestion)}
              >
                ${suggestion}
              </button>
            `,
          )}
        </div>
      </div>

      <aside class="workspace-rail">
        <section class="workspace-rail__panel workspace-rail__panel--model">
          <div class="workspace-rail__eyebrow">Model switch</div>
          <div class="workspace-rail__title">Current chat model</div>
          <div class="workspace-rail__copy">
            Change the active topic model here, then continue directly into chat.
          </div>
          <label class="field workspace-rail__field">
            <select
              .value=${props.modelCurrentOverride}
              ?disabled=${props.modelDisabled}
              @change=${(e: Event) =>
                props.onSwitchModel((e.target as HTMLSelectElement).value.trim())}
            >
              <option value="" ?selected=${props.modelCurrentOverride === ""}>
                ${props.modelDefaultLabel}
              </option>
              ${props.modelOptions.map(
                (option) => html`
                  <option value=${option.value} ?selected=${option.value === props.modelCurrentOverride}>
                    ${option.label}
                  </option>
                `,
              )}
            </select>
          </label>
          <div class="workspace-rail__hint">
            ${props.modelCurrentOverride ? "Using topic override" : props.modelDefaultLabel}
          </div>
        </section>

        <section class="workspace-rail__panel">
          <div class="workspace-rail__eyebrow">Recent topics</div>
          <div class="workspace-rail__title">Continue where you left off</div>
          <div class="workspace-topic-list">
            ${
              recentTopics.length === 0
                ? html`<div class="workspace-rail__empty">No recent topics yet.</div>`
                : recentTopics.map(
                    (topic) => html`
                      <button
                        class="workspace-topic"
                        type="button"
                        @click=${() => props.onOpenSession(topic.key)}
                      >
                        <span class="workspace-topic__title">
                          ${resolveSessionDisplayName(topic.key, topic)}
                        </span>
                        <span class="workspace-topic__meta">
                          ${
                            topic.updatedAt
                              ? formatRelativeTimestamp(topic.updatedAt)
                              : "No recent activity"
                          }
                        </span>
                      </button>
                    `,
                  )
            }
          </div>
        </section>

        <section class="workspace-rail__panel">
          <div class="workspace-rail__eyebrow">Quick commands</div>
          <div class="workspace-rail__title">Fast entry into common flows</div>
          <div class="workspace-shortcut-list">
            ${quickCommands.map(
              (command) => html`
                <button
                  class="workspace-shortcut"
                  type="button"
                  @click=${() => props.onQuickCommand(`/${command.name}`)}
                >
                  <span class="workspace-shortcut__name">/${command.name}</span>
                  <span class="workspace-shortcut__desc">${command.description}</span>
                </button>
              `,
            )}
          </div>
        </section>
      </aside>
    </section>
  `;
}

function renderWorkspaceActions(props: OverviewProps) {
  const actions = [
    {
      title: "New Topic",
      copy: "Open a fresh conversation and route it into the control workspace.",
      icon: icons.plus,
      action: () => props.onNewTopic(),
    },
    {
      title: "Models & Agents",
      copy: "Tune model defaults, agent behavior, and AI operating surfaces.",
      icon: icons.spark,
      action: () => props.onNavigate("aiAgents"),
    },
    {
      title: "Skills",
      copy: "Install, enable, and maintain runtime skills from one place.",
      icon: icons.zap,
      action: () => props.onNavigate("skills"),
    },
    {
      title: "Automation",
      copy: "Configure hooks, bindings, and runtime automation behavior.",
      icon: icons.terminal,
      action: () => props.onNavigate("automation"),
    },
    {
      title: "Usage",
      copy: "Review cost, throughput, messages, and token usage trends.",
      icon: icons.barChart,
      action: () => props.onNavigate("usage"),
    },
    {
      title: "Scheduled Tasks",
      copy: "Manage cron jobs, alerts, and run history.",
      icon: icons.scrollText,
      action: () => props.onNavigate("cron"),
    },
    {
      title: "Settings",
      copy: "Edit channel, appearance, infrastructure, and control settings.",
      icon: icons.settings,
      action: () => props.onNavigate("config"),
    },
    {
      title: "Quick Commands",
      copy: "Jump into slash commands and operator shortcuts without hunting menus.",
      icon: icons.messageSquare,
      action: () => props.onOpenChat(),
    },
  ];

  return html`
    <section class="workspace-directory">
      <div class="workspace-directory__head">
        <div>
          <div class="workspace-directory__eyebrow">Control directory</div>
          <h3 class="workspace-directory__title">Everything you asked for is reachable from the homepage.</h3>
        </div>
        <p class="workspace-directory__copy">
          Keep the homepage focused on entry points and decision-making, then drop into the deeper
          tabs only when you need detail.
        </p>
      </div>

      <div class="workspace-actions">
      ${actions.map(
        (entry) => html`
          <button class="workspace-action" type="button" @click=${entry.action}>
            <span class="workspace-action__icon">${entry.icon}</span>
            <span class="workspace-action__title">${entry.title}</span>
            <span class="workspace-action__copy">${entry.copy}</span>
          </button>
        `,
      )}
      </div>
    </section>
  `;
}

export function renderOverview(props: OverviewProps) {
  const snapshot = props.hello?.snapshot as
    | {
        uptimeMs?: number;
        authMode?: "none" | "token" | "password" | "trusted-proxy";
      }
    | undefined;
  const uptime = snapshot?.uptimeMs ? formatDurationHuman(snapshot.uptimeMs) : t("common.na");
  const tickIntervalMs = props.hello?.policy?.tickIntervalMs;
  const tick = tickIntervalMs
    ? `${(tickIntervalMs / 1000).toFixed(tickIntervalMs % 1000 === 0 ? 0 : 1)}s`
    : t("common.na");
  const authMode = snapshot?.authMode;
  const isTrustedProxy = authMode === "trusted-proxy";

  const pairingHint = (() => {
    if (!shouldShowPairingHint(props.connected, props.lastError, props.lastErrorCode)) {
      return null;
    }
    return html`
      <div class="muted" style="margin-top: 8px">
        ${t("overview.pairing.hint")}
        <div style="margin-top: 6px">
          <span class="mono">openclaw devices list</span><br />
          <span class="mono">openclaw devices approve &lt;requestId&gt;</span>
        </div>
        <div style="margin-top: 6px; font-size: 12px;">
          ${t("overview.pairing.mobileHint")}
        </div>
        <div style="margin-top: 6px">
          <a
            class="session-link"
            href="https://docs.openclaw.ai/web/control-ui#device-pairing-first-connection"
            target=${EXTERNAL_LINK_TARGET}
            rel=${buildExternalLinkRel()}
            title="Device pairing docs (opens in new tab)"
            >Docs: Device pairing</a
          >
        </div>
      </div>
    `;
  })();

  const authHint = (() => {
    const authHintKind = resolveAuthHintKind({
      connected: props.connected,
      lastError: props.lastError,
      lastErrorCode: props.lastErrorCode,
      hasToken: Boolean(props.settings.token.trim()),
      hasPassword: Boolean(props.password.trim()),
    });
    if (authHintKind == null) {
      return null;
    }
    if (authHintKind === "required") {
      return html`
        <div class="muted" style="margin-top: 8px">
          ${t("overview.auth.required")}
          <div style="margin-top: 6px">
            <span class="mono">openclaw dashboard --no-open</span> -> tokenized URL<br />
            <span class="mono">openclaw doctor --generate-gateway-token</span> -> set token
          </div>
          <div style="margin-top: 6px">
            <a
              class="session-link"
              href="https://docs.openclaw.ai/web/dashboard"
              target=${EXTERNAL_LINK_TARGET}
              rel=${buildExternalLinkRel()}
              title="Control UI auth docs (opens in new tab)"
              >Docs: Control UI auth</a
            >
          </div>
        </div>
      `;
    }
    return html`
      <div class="muted" style="margin-top: 8px">
        ${t("overview.auth.failed", { command: "openclaw dashboard --no-open" })}
        <div style="margin-top: 6px">
          <a
            class="session-link"
            href="https://docs.openclaw.ai/web/dashboard"
            target=${EXTERNAL_LINK_TARGET}
            rel=${buildExternalLinkRel()}
            title="Control UI auth docs (opens in new tab)"
            >Docs: Control UI auth</a
          >
        </div>
      </div>
    `;
  })();

  const insecureContextHint = (() => {
    if (props.connected || !props.lastError) {
      return null;
    }
    const isSecureContext = typeof window !== "undefined" ? window.isSecureContext : true;
    if (isSecureContext) {
      return null;
    }
    if (!shouldShowInsecureContextHint(props.connected, props.lastError, props.lastErrorCode)) {
      return null;
    }
    return html`
      <div class="muted" style="margin-top: 8px">
        ${t("overview.insecure.hint", { url: "http://127.0.0.1:18789" })}
        <div style="margin-top: 6px">
          ${t("overview.insecure.stayHttp", {
            config: "gateway.controlUi.allowInsecureAuth: true",
          })}
        </div>
        <div style="margin-top: 6px">
          <a
            class="session-link"
            href="https://docs.openclaw.ai/gateway/tailscale"
            target=${EXTERNAL_LINK_TARGET}
            rel=${buildExternalLinkRel()}
            title="Tailscale Serve docs (opens in new tab)"
            >Docs: Tailscale Serve</a
          >
          <span class="muted"> / </span>
          <a
            class="session-link"
            href="https://docs.openclaw.ai/web/control-ui#insecure-http"
            target=${EXTERNAL_LINK_TARGET}
            rel=${buildExternalLinkRel()}
            title="Insecure HTTP docs (opens in new tab)"
            >Docs: Insecure HTTP</a
          >
        </div>
      </div>
    `;
  })();

  const currentLocale = isSupportedLocale(props.settings.locale)
    ? props.settings.locale
    : i18n.getLocale();

  return html`
    ${renderWorkspaceHero(props)}
    ${renderWorkspaceActions(props)}

    <section class="grid grid-cols-2">
      <div class="card">
        <div class="card-title">${t("overview.access.title")}</div>
        <div class="card-sub">
          Gateway access, saved credentials, and current session routing.
        </div>
        <div class="ov-access-grid" style="margin-top: 16px;">
          <label class="field ov-access-grid__full">
            <span>${t("overview.access.wsUrl")}</span>
            <input
              .value=${props.settings.gatewayUrl}
              @input=${(e: Event) => {
                const v = (e.target as HTMLInputElement).value;
                props.onSettingsChange({
                  ...props.settings,
                  gatewayUrl: v,
                  token: v.trim() === props.settings.gatewayUrl.trim() ? props.settings.token : "",
                });
              }}
              placeholder="ws://100.x.y.z:18789"
            />
          </label>
          ${
            isTrustedProxy
              ? nothing
              : html`
                  <label class="field">
                    <span>${t("overview.access.token")}</span>
                    <div style="display: flex; align-items: center; gap: 8px;">
                      <input
                        type=${props.showGatewayToken ? "text" : "password"}
                        autocomplete="off"
                        style="flex: 1;"
                        .value=${props.settings.token}
                        @input=${(e: Event) => {
                          const v = (e.target as HTMLInputElement).value;
                          props.onSettingsChange({ ...props.settings, token: v });
                        }}
                        placeholder="OPENCLAW_GATEWAY_TOKEN"
                      />
                      <button
                        type="button"
                        class="btn btn--icon ${props.showGatewayToken ? "active" : ""}"
                        style="width: 36px; height: 36px;"
                        title=${props.showGatewayToken ? "Hide token" : "Show token"}
                        aria-label="Toggle token visibility"
                        aria-pressed=${props.showGatewayToken}
                        @click=${props.onToggleGatewayTokenVisibility}
                      >
                        ${props.showGatewayToken ? icons.eye : icons.eyeOff}
                      </button>
                    </div>
                  </label>
                  <label class="field">
                    <span>${t("overview.access.password")}</span>
                    <div style="display: flex; align-items: center; gap: 8px;">
                      <input
                        type=${props.showGatewayPassword ? "text" : "password"}
                        autocomplete="off"
                        style="flex: 1;"
                        .value=${props.password}
                        @input=${(e: Event) => {
                          const v = (e.target as HTMLInputElement).value;
                          props.onPasswordChange(v);
                        }}
                        placeholder="system or shared password"
                      />
                      <button
                        type="button"
                        class="btn btn--icon ${props.showGatewayPassword ? "active" : ""}"
                        style="width: 36px; height: 36px;"
                        title=${props.showGatewayPassword ? "Hide password" : "Show password"}
                        aria-label="Toggle password visibility"
                        aria-pressed=${props.showGatewayPassword}
                        @click=${props.onToggleGatewayPasswordVisibility}
                      >
                        ${props.showGatewayPassword ? icons.eye : icons.eyeOff}
                      </button>
                    </div>
                  </label>
                `
          }
          <label class="field">
            <span>${t("overview.access.sessionKey")}</span>
            <input
              .value=${props.settings.sessionKey}
              @input=${(e: Event) => {
                const v = (e.target as HTMLInputElement).value;
                props.onSessionKeyChange(v);
              }}
            />
          </label>
          <label class="field">
            <span>${t("overview.access.language")}</span>
            <select
              data-overview-locale-select="true"
              .value=${currentLocale}
              @change=${(e: Event) => {
                const v = (e.target as HTMLSelectElement).value as Locale;
                void i18n.setLocale(v);
                props.onSettingsChange({ ...props.settings, locale: v });
              }}
            >
              ${SUPPORTED_LOCALES.map((loc) => {
                const key = loc.replace(/-([a-zA-Z])/g, (_, c) => c.toUpperCase());
                return html`<option value=${loc} ?selected=${currentLocale === loc}>
                  ${t(`languages.${key}`)}
                </option>`;
              })}
            </select>
          </label>
        </div>
        <div class="row" style="margin-top: 14px;">
          <button class="btn" @click=${() => props.onConnect()}>${t("common.connect")}</button>
          <button class="btn" @click=${() => props.onRefresh()}>${t("common.refresh")}</button>
          <span class="muted">
            ${isTrustedProxy ? t("overview.access.trustedProxy") : t("overview.access.connectHint")}
          </span>
        </div>
        ${
          !props.connected
            ? html`
                <div class="login-gate__help" style="margin-top: 16px;">
                  <div class="login-gate__help-title">${t("overview.connection.title")}</div>
                  <ol class="login-gate__steps">
                    <li>${t("overview.connection.step1")}<code>openclaw gateway run</code></li>
                    <li>${t("overview.connection.step2")}<code>openclaw dashboard --no-open</code></li>
                    <li>${t("overview.connection.step3")}</li>
                    <li>${t("overview.connection.step4")}<code>openclaw doctor --generate-gateway-token</code></li>
                  </ol>
                  <div class="login-gate__docs">
                    ${t("overview.connection.docsHint")}
                    <a
                      class="session-link"
                      href="https://docs.openclaw.ai/web/dashboard"
                      target="_blank"
                      rel="noreferrer"
                    >${t("overview.connection.docsLink")}</a>
                  </div>
                </div>
              `
            : nothing
        }
      </div>

      <div class="card">
        <div class="card-title">${t("overview.snapshot.title")}</div>
        <div class="card-sub">High-level runtime health for the current control session.</div>
        <div class="stat-grid" style="margin-top: 16px;">
          <div class="stat">
            <div class="stat-label">${t("overview.snapshot.status")}</div>
            <div class="stat-value ${props.connected ? "ok" : "warn"}">
              ${props.connected ? t("common.ok") : t("common.offline")}
            </div>
          </div>
          <div class="stat">
            <div class="stat-label">${t("overview.snapshot.uptime")}</div>
            <div class="stat-value">${uptime}</div>
          </div>
          <div class="stat">
            <div class="stat-label">${t("overview.snapshot.tickInterval")}</div>
            <div class="stat-value">${tick}</div>
          </div>
          <div class="stat">
            <div class="stat-label">${t("overview.snapshot.lastChannelsRefresh")}</div>
            <div class="stat-value">
              ${props.lastChannelsRefresh ? formatRelativeTimestamp(props.lastChannelsRefresh) : t("common.na")}
            </div>
          </div>
        </div>
        ${
          props.lastError
            ? html`<div class="callout danger" style="margin-top: 14px;">
                <div>${props.lastError}</div>
                ${pairingHint ?? nothing}
                ${authHint ?? nothing}
                ${insecureContextHint ?? nothing}
              </div>`
            : html`
                <div class="callout" style="margin-top: 14px">
                  ${t("overview.snapshot.channelsHint")}
                </div>
              `
        }
      </div>
    </section>

    <div class="ov-section-divider"></div>

    ${renderOverviewCards({
      usageResult: props.usageResult,
      sessionsResult: props.sessionsResult,
      skillsReport: props.skillsReport,
      cronJobs: props.cronJobs,
      cronStatus: props.cronStatus,
      presenceCount: props.presenceCount,
      onNavigate: props.onNavigate,
    })}

    ${renderOverviewAttention({ items: props.attentionItems })}

    <div class="ov-section-divider"></div>

    <div class="ov-bottom-grid">
      ${renderOverviewEventLog({
        events: props.eventLog,
      })}

      ${renderOverviewLogTail({
        lines: props.overviewLogLines,
        onRefreshLogs: props.onRefreshLogs,
      })}
    </div>
  `;
}
