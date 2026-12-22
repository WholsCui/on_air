/*
 * on_air_neo/types.ts — 迁移后的共享类型
 * 编译：npx tsc -p tsconfig.json → src/packages/on_air_neo/types.js
 */

/** FIELD_SPEC 里单个字段的规格 */
export interface FieldSpec {
    type: string;
    group?: string;
    label?: string;
    min?: number;
    int?: boolean;
    order?: number;
    values?: string[];
    slots?: string[];
}

/** formula.json 的整体形状（字段很多，用索引签名兜底） */
export interface FormulaConfig {
    a: number;
    b: number;
    c: number;
    idle_threshold_minutes: number;
    cooldown_minutes: number;
    max_wake_stops: number;
    character_card_name: string;
    send_mode: string;
    awake_mode: string;
    awake_messages: string[];
    jealousy_tiers: string[][];
    quiet_enabled: boolean;
    quiet_day_enabled: boolean;
    quiet_night_enabled: boolean;
    quiet_day_start: string;
    quiet_day_end: string;
    quiet_night_start: string;
    quiet_night_end: string;
    quiet_dates: Record<string, string>;
    school_day_auto_quiet: boolean;
    student_mode: boolean;
    date_quiet_enabled: boolean;
    holiday_dates: string[];
    holiday_fetch_date: string;
    chat_id: string;
    chat_ids: string[];
    chat_id_source?: string;
    quiet_suggest: any;
    [key: string]: any;
}

/** validateBySpec 的返回值 */
export interface ValidationResult {
    ok: boolean;
    msg?: string;
    value?: any;
}

/** 日期级静默命中结果 */
export interface DateQuietState {
    active: boolean;
    kind?: string;
    date?: string;
}
