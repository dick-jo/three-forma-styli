type Families = Readonly<Record<string, unknown>>;

type Runtime = {
	/** Colours customers may set in their own themes at runtime. */
	readonly colorThemes?: { readonly colors: readonly string[] };
};

type Output = {
	/** Relative to the config file. Default `./generated`. */
	readonly directory?: string;
	/** Also write generated/figma.json for the TFS Figma plugin. */
	readonly figma?: {
		/** Modes per axis to carry into Figma (4 per collection). Default: all. */
		readonly modes?: Readonly<Record<string, readonly string[]>>;
	};
};

/** tfs.config.ts: the assembled system, runtime options and where output goes. */
type RootConfig = {
	readonly extends?: undefined;
	readonly system: Families;
	readonly runtime?: Runtime;
	readonly output?: Output;
};

/**
 * A theme of another config: `system` holds only the entries it replaces, each one
 * whole. It changes values, never names, and writes to its own folder.
 */
type ThemeConfig = {
	readonly extends: ConfigInput;
	readonly system?: Families;
	readonly runtime?: Runtime;
	readonly output: Output & { readonly directory: string };
};

export type ConfigInput = RootConfig | ThemeConfig;

export function defineConfig<const T extends ConfigInput>(config: T): T {
	return config;
}
