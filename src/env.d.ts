interface ImportMetaEnv {
  /** Release version, stamped by the release; empty outside a release build. */
  readonly PUBLIC_VERSION: string;
  /** Release timestamp, stamped by the release; empty outside a release build. */
  readonly PUBLIC_RELEASED_AT: string;
  /** Git host of the released commit, stamped by the release; empty outside a release build. */
  readonly PUBLIC_SOURCE_HOST: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
