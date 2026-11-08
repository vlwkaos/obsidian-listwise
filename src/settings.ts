// Settings mirror obsidian-outliner's (src/services/Settings.ts) so users can switch over.

import { App, PluginSettingTab, Setting, SettingDefinitionItem } from 'obsidian';
import type ListwisePlugin from './main';

export type StickCursor = 'never' | 'bullet-only' | 'bullet-and-checkbox';
export type LineAction = 'none' | 'zoom-in' | 'toggle-folding';

export interface ListwiseSettings {
	styleLists: boolean;
	stickCursor: StickCursor;
	betterEnter: boolean;
	betterTab: boolean;
	betterVimO: boolean;
	selectAll: boolean;
	listLines: boolean;
	listLineAction: LineAction;
	dnd: boolean;
	debug: boolean;
}

const DEFAULT_SETTINGS: ListwiseSettings = {
	styleLists: true,
	stickCursor: 'bullet-and-checkbox',
	betterEnter: true,
	betterTab: true,
	betterVimO: true,
	selectAll: true,
	listLines: false,
	listLineAction: 'toggle-folding',
	dnd: true,
	debug: false,
};

const STICK_OPTIONS: Record<StickCursor, string> = {
	never: 'Never',
	'bullet-only': 'Stick cursor out of bullets',
	'bullet-and-checkbox': 'Stick cursor out of bullets and checkboxes',
};
const LINE_OPTIONS: Record<LineAction, string> = { none: 'None', 'zoom-in': 'Zoom in', 'toggle-folding': 'Toggle folding' };

/** Accept saved data from older versions or hand edits; unknown values fall back to defaults. */
export function readSettings(raw: unknown): ListwiseSettings {
	const data = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
	const out = { ...DEFAULT_SETTINGS };
	for (const key of Object.keys(DEFAULT_SETTINGS) as Array<keyof ListwiseSettings>) {
		if (typeof data[key] === typeof DEFAULT_SETTINGS[key]) (out as Record<string, unknown>)[key] = data[key];
	}
	if (!(out.stickCursor in STICK_OPTIONS)) out.stickCursor = DEFAULT_SETTINGS.stickCursor;
	if (!(out.listLineAction in LINE_OPTIONS)) out.listLineAction = DEFAULT_SETTINGS.listLineAction;
	return out;
}

type Key = keyof ListwiseSettings;
/** A toggle, or a dropdown when `options` is set. */
interface Def {
	key: Key;
	name: string;
	desc?: string;
	options?: Record<string, string>;
}

const DEFS: Def[] = [
	{
		key: 'stickCursor',
		name: 'Stick the cursor to the content',
		desc: 'Keep the cursor and selections from landing on bullets and checkboxes. Also enables the Backspace and Delete list behavior.',
		options: STICK_OPTIONS,
	},
	{ key: 'betterTab', name: 'Enhance the Tab key', desc: 'Tab and Shift+Tab indent and outdent the selected items with their children.' },
	{
		key: 'betterEnter',
		name: 'Enhance the Enter key',
		desc: 'Enter outdents an empty item, adds a first child under an open parent and carries checkboxes.',
	},
	{ key: 'betterVimO', name: 'Vim-mode o/O inserts list items', desc: 'Takes effect after an app restart when turned off.' },
	{
		key: 'selectAll',
		name: 'Enhance Ctrl+A or Cmd+A',
		desc: 'Each press selects a larger part of the list: the item, its children, each parent, the whole list.',
	},
	{ key: 'styleLists', name: 'Improve the style of your lists' },
	{ key: 'listLines', name: 'Draw vertical indentation lines' },
	{ key: 'listLineAction', name: 'Vertical indentation line click action', options: LINE_OPTIONS },
	{ key: 'dnd', name: 'Drag and drop', desc: 'Drag a bullet to move the item with its children. Desktop only.' },
	{ key: 'debug', name: 'Debug mode', desc: 'Log list operations to the developer console.' },
];

/**
 * Obsidian 1.13+ renders `getSettingDefinitions()` (and indexes it for settings search);
 * older versions call `display()`. Both read the same `DEFS`.
 * @see https://docs.obsidian.md/Plugins/User+interface/Settings
 */
export class ListwiseSettingTab extends PluginSettingTab {
	constructor(
		app: App,
		private plugin: ListwisePlugin,
	) {
		super(app, plugin);
	}

	getSettingDefinitions(): SettingDefinitionItem[] {
		return DEFS.map(({ key, name, desc, options }) => ({
			name,
			desc,
			control: options
				? { type: 'dropdown', key, options, defaultValue: DEFAULT_SETTINGS[key] as string }
				: { type: 'toggle', key, defaultValue: DEFAULT_SETTINGS[key] as boolean },
		}));
	}

	getControlValue(key: string): unknown {
		return this.plugin.settings[key as Key];
	}

	setControlValue(key: string, value: unknown): Promise<void> {
		return this.plugin.updateSettings(readSettings({ ...this.plugin.settings, [key]: value }));
	}

	display() {
		const { containerEl } = this;
		containerEl.empty();
		for (const { key, name, desc, options } of DEFS) {
			const setting = new Setting(containerEl).setName(name);
			if (desc) setting.setDesc(desc);
			const value = this.getControlValue(key);
			if (options) setting.addDropdown((d) => d.addOptions(options).setValue(value as string).onChange((v) => this.setControlValue(key, v)));
			else setting.addToggle((t) => t.setValue(value as boolean).onChange((v) => this.setControlValue(key, v)));
		}
	}
}
