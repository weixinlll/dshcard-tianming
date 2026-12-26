import { V4_SCREENS, formatEraYearLabel, formatLunarMonth } from '../contracts.mjs';
import { CHRONICLE_V4_EVENT_LABELS } from './palace-war-chronicle-data.mjs';
import { AUDIENCE_SCREEN_STYLE } from '../theme/audience-style.mjs';
import { HAREM_SCREEN_STYLE } from '../theme/harem-style.mjs';
import { WAR_SCREEN_STYLE } from '../theme/war-style.mjs';
import { RECORDS_SCREEN_STYLE } from '../theme/records-style.mjs';
import { createStageAudienceScreen } from './warm-pavilion.mjs';
import { createHaremJadeScreen } from './harem-jade.mjs';
import { createFrontierWarScreen } from './frontier-war.mjs';
import { createVeritableRecordScreen } from './veritable-record.mjs';

const PALACE_WAR_CSS = [AUDIENCE_SCREEN_STYLE, HAREM_SCREEN_STYLE, WAR_SCREEN_STYLE, RECORDS_SCREEN_STYLE].join("\n");

export function createPalaceWarChronicleScreens({
  React,
  atmosphereFx = null,
  resolveAssetUrl = () => '',
  playSfx = () => {},
  triggerSealFx = () => {},
  resolvePortrait = () => 'portrait_elder_cabinet.jpg',
  resolveSprite = () => 'sprite_elder_cabinet.webp',
  renderReturnSeal,
  renderStatBar,
}) {
  const h = React.createElement;
  const SmokeFx = atmosphereFx?.IncenseSmokeOverlay || atmosphereFx?.IncenseSmokeFx || null;
  const SnowFx = atmosphereFx?.SnowfallOverlay || null;
  const BeaconFx = atmosphereFx?.BeaconFireMarker || null;
  const SpriteAura = atmosphereFx?.StageSpriteAura || null;

  function assetUrl(file, propResolver) {
    const fn = typeof propResolver === 'function' ? propResolver : resolveAssetUrl;
    return typeof fn === 'function' ? fn(file) || '' : '';
  }

  function sound(kind, propPlay) {
    const fn = typeof propPlay === 'function' ? propPlay : playSfx;
    if (typeof fn === 'function') fn(kind);
  }

  function sealFx(text, props) {
    const fn = props?.triggerSealFx || props?.onTriggerSeal || triggerSealFx;
    if (typeof fn === 'function') fn(text);
  }

  function goBackMap(props) {
    if (typeof props?.onReturnMap === 'function') {
      props.onReturnMap();
      return;
    }
    sound('scroll', props?.playSfx);
    props?.onNavigate?.(V4_SCREENS.AFTER_COURT || V4_SCREENS.INK_MAP);
  }

  function formatYearCn(y) {
    if (typeof formatEraYearLabel === 'function') return formatEraYearLabel(y);
    const n = Number(y) || 1;
    if (n === 1) return '元年';
    const cn = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
    if (n < 10) return `${cn[n]}年`;
    return `${n}年`;
  }

  function formatClassicalReignDate(rawLabel, cal) {
    const src = String(rawLabel || '').trim();
    const matched = src.match(/^([^\d]+?)(\d+)年(\d+)月/);
    if (matched) {
      const era = matched[1];
      const yr = formatYearCn(Number(matched[2]));
      const mo = typeof formatLunarMonth === 'function' ? formatLunarMonth(Number(matched[3])) : `${matched[3]}月`;
      return `${era}${yr}·${mo}`;
    }
    if (src && !/\d/.test(src)) return src;
    const era = cal?.eraName || '崇祯';
    const yr = formatYearCn(cal?.eraYear || 1);
    const mo = typeof formatLunarMonth === 'function' ? formatLunarMonth(cal?.month || 11) : '仲冬';
    return `${era}${yr}·${mo}`;
  }

  function toChineseHighlight(hl) {
    if (hl?.payload?.summary) return hl.payload.summary;
    if (hl?.type === 'GARRISON_OFFENSIVE_RESOLVED' && hl?.payload?.garrisonName) {
      return `${hl.payload.garrisonName}主动出击敌寇，战果「${hl.payload.tier || '交锋'}」`;
    }
    if (hl?.type === 'GARRISON_TROOPS_RECRUITED' && hl?.payload?.garrisonName) {
      return `${hl.payload.garrisonName}招兵扩军 ${((hl.payload.troopsGain || 0) / 10000).toFixed(1)} 万`;
    }
    if (hl?.type === 'GARRISON_TRAINED_EQUIPPED' && hl?.payload?.garrisonName) {
      return `${hl.payload.garrisonName}整军练兵并换装新械`;
    }
    if (hl?.payload?.title) return `颁议《${hl.payload.title}》`;
    if (hl?.payload?.reformName) return `变法国策《${hl.payload.reformName}》`;
    if (hl?.payload?.ministerName && hl?.type === 'MINISTER_APPOINTED') {
      return `诏授${hl.payload.ministerName}任${hl.payload.officeTitle || '要职'}`;
    }
    return CHRONICLE_V4_EVENT_LABELS[hl?.type] || '朝堂百司按例循行庶政';
  }

  // =========================================================================
  // 07 暖阁召对·飞白泼墨光影舞台
  // =========================================================================

  const shared = {
    PALACE_WAR_CSS,
    React,
    resolveAssetUrl,
    playSfx,
    resolveSprite,
    renderReturnSeal,
    h,
    SmokeFx,
    SpriteAura,
    assetUrl,
    sound,
    goBackMap,
    formatYearCn,
    renderStatBar,
    SnowFx,
    BeaconFx,
    formatClassicalReignDate,
    toChineseHighlight,
  };
  const StageAudienceScreen = createStageAudienceScreen(shared);
  const HaremJadeScreen = createHaremJadeScreen(shared);
  const FrontierWarScreen = createFrontierWarScreen(shared);
  const VeritableRecordScreen = createVeritableRecordScreen(shared);

  return Object.freeze({
    [V4_SCREENS.STAGE_AUDIENCE]: StageAudienceScreen,
    [V4_SCREENS.HAREM_JADE]: HaremJadeScreen,
    [V4_SCREENS.FRONTIER_WAR]: FrontierWarScreen,
    [V4_SCREENS.VERITABLE_RECORD]: VeritableRecordScreen,
  });
}
