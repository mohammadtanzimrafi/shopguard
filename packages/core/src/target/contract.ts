import type { APIRequestContext, BrowserContextOptions } from '@playwright/test';
import type { SutPin } from '../config/schema';

/**
 * Version of the TargetPack contract. A breaking change bumps the major version,
 * and the registry refuses packs written for another major version.
 */
export const TARGET_CONTRACT_VERSION = '1.0.0';

export type RoleName = 'guest' | 'customer' | 'admin';
/** Who a test acts as. customerB is a second, independent customer for access-control tests. */
export type Persona = 'guest' | 'customer' | 'customerB' | 'admin';
export type StorageState = Exclude<BrowserContextOptions['storageState'], string | undefined>;

export interface RoleSpec {
  description: string;
  /** Seeded accounts (such as a demo admin) are used read-only; other roles get fresh accounts per worker. */
  seeded?: { email: string };
}

export interface Account {
  role: Exclude<RoleName, 'guest'>;
  email: string;
  password: string;
  id?: number | string;
  /** Pack-specific details, e.g. a security answer needed for password reset. */
  data?: Record<string, unknown>;
}

export interface AuthContext {
  /**
   * Request context bound to the target's baseURL, owned by the caller and shared by every persona of the worker.
   * Its cookie jar is shared too: a pack whose session lives in a cookie should sign in on its own context
   * (`playwright.request.newContext()`) and return the cookie in the storage state, as the PrestaShop pack does.
   */
  request: APIRequestContext;
  baseURL: string;
  runId: string;
  workerIndex: number;
  /** Sequence number of the account within the worker (1 for customer, 2 for customerB, ...). */
  sequence: number;
}

/** What a successful sign-in gives a test: headers for API clients and storage for browsers. */
export interface SignedInSession {
  headers: Record<string, string>;
  storageState: StorageState;
  /** Script added to every page before app code runs, for state storage state cannot hold (sessionStorage). */
  initScript?: string;
  /** Pack-specific data, e.g. the customer's basket id. */
  data?: Record<string, unknown>;
}

export interface RoleSession extends SignedInSession {
  persona: Persona;
  account?: Account;
  data: Record<string, unknown>;
}

export interface AuthStrategy {
  /** Creates a fresh account through the app's API. Called once per worker and persona. */
  createAccount(role: 'customer', ctx: AuthContext): Promise<Account>;
  /** Signs an account in through the API (preferred) or the UI (fallback). */
  signIn(account: Account, ctx: AuthContext): Promise<SignedInSession>;
}

export type PageSuite = 'smoke' | 'a11y' | 'visual' | 'perf';

export interface PageSpec {
  /** Stable id used in test titles, snapshot names and reports. */
  name: string;
  /** Path relative to baseURL, e.g. '/#/login'. */
  path: string;
  /** Who opens the page; defaults to guest. */
  persona?: Persona;
  /** Selector that proves the page rendered. Generic suites wait for it before checking. */
  ready?: string;
  /** Selectors masked in visual snapshots (dynamic content). */
  masks?: string[];
  /** Generic suites this page takes part in. Smoke is implied for every page. */
  suites?: PageSuite[];
}

export interface Capabilities {
  api: boolean;
  checkout: boolean;
  /** Languages the pinned version offers and the suites test, English first. */
  languages: string[];
  a11y: boolean;
  visual: boolean;
  perf: boolean;
  zap: boolean;
}

export type Severity = 'S1' | 'S2' | 'S3' | 'S4';

/** A defect that exists by design (or is not yet fixed) and stays visible without blocking the pipeline. */
export interface KnownDefect {
  id: string;
  title: string;
  severity: Severity;
  /** Bug report: a GitHub issue URL or a repository path. */
  link: string;
  /** Keys generic suites look up, e.g. 'headers:content-security-policy'. */
  matches?: string[];
}

export interface PerfSettings {
  /** Pages Lighthouse CI measures, by PageSpec name. */
  lighthousePages?: string[];
  /** Search endpoint the generic k6 search scenario calls. */
  search?: { path: string; queryParam: string; terms: string[] };
}

export interface SecuritySettings {
  /** ZAP context plan under security/zap/contexts/. */
  zapContext?: string;
  /** OpenAPI document for the ZAP API scan, as a repository path (e.g. security/zap/openapi/<target>.yaml). */
  apiDefinition?: string;
}

export interface TargetPack {
  id: string;
  name: string;
  contractVersion: string;
  /** Default URL of a local stack; SG_BASE_URL overrides it. */
  baseURL: string;
  sut: SutPin & {
    /** Reads the version the running app reports, or undefined when the app does not expose it. */
    versionProbe?: (request: APIRequestContext) => Promise<string | undefined>;
  };
  roles: Record<RoleName, RoleSpec>;
  auth: AuthStrategy;
  pages: PageSpec[];
  capabilities: Capabilities;
  ui?: {
    /** Cookies every persona starts with (set for the configured host), e.g. to dismiss consent banners. */
    cookies?: Record<string, string>;
    /** Console errors that are expected for this app. */
    consoleErrorAllowList?: RegExp[];
    /** Transient overlays (toasts, notifications) masked in visual snapshots and excluded from a11y scans. */
    transientSelectors?: string[];
    testIdAttribute?: string;
  };
  perf?: PerfSettings;
  security?: SecuritySettings;
  knownDefects?: KnownDefect[];
}

/** Identity helper that gives pack authors type checking and editor help. */
export function defineTarget(pack: TargetPack): TargetPack {
  return pack;
}
