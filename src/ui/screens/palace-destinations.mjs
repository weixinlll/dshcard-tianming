import { personalMemorial } from '../../kernel/order-terms.mjs';
import { V4_SCREENS, formatSilverWan } from '../contracts.mjs';
import { emperorLifeToCnNum } from './emperor-life-theater-data.mjs';

function urgentGarrison(town, turn) {
  if (town.supplyDays < 20) return '存粮仅余 ' + town.supplyDays + ' 日';
  if (town.enemyPressure >= 75 && !town.front?.truce && !town.front?.disposition && town.lastBattle?.turn !== turn) {
    return '敌压 ' + town.enemyPressure + '，谨防袭营';
  }
  if (town.arrearsMonths >= 3) return '欠饷 ' + town.arrearsMonths + ' 月';
  if (town.morale < 40) return '军心仅余 ' + town.morale;
  return '';
}

export function palaceDestinations({ props, pendingMemCount, treasuryReported, armyMorale,
  pregnantConsort, jealousConsort, consorts, ministerList, agentsTotal, vassalCount, dynastyName,
  popularMorale, fireSfx, goToScreen, handleOpenWorldMap }) {
  const { data } = props;
  const song = data?.meta?.scenarioId === 'song_1140';
  const jiajing = data?.meta?.scenarioId === 'ming_1542_jiajing';
  const hall = song ? '垂拱殿' : jiajing ? '西苑无逸殿' : '奉天殿';
  const distressed = Object.values(data?.militaryView?.garrisons || {})
    .map(town => ({ ...town, reason: urgentGarrison(town, data.meta.turn) }))
    .filter(town => town.reason)
    .sort((a, b) => a.supplyDays - b.supplyDays || b.enemyPressure - a.enemyPressure);
  const urgentTown = distressed[0];
  const crisisCount = distressed.length;
  const activeCases = Object.values(data?.espionageView?.hooks || {}).filter(hook => hook.investigated && !hook.consumed);
  const missions = data?.espionageView?.missions?.length || 0;
  const trips = data?.diplomacyView?.expeditions?.length || 0;
  const ended = data?.emperorView?.courtOpen === false;
  const govMode = data?.courtView?.governanceMode || 'personal';
  const govBadge =
    govMode === 'chancellor'
      ? '首辅代政中'
      : govMode === 'eunuch'
        ? '司礼代批中'
        : '天子亲政';

  // 9 Illustrated Governance Halls for Tab 1 (紫禁理政)
  const letters = consorts.filter(c => !c.confined && c.evening?.matter?.stage === 'answer');
  const governanceHalls = [
    {
      id: 'hall_debate',
      title: hall + (ended ? ' · 已退朝' : ' · 早朝听政'),
      disabled: ended,
      desc: ended ? '安寝至下周，再开朝会' : '问群臣、听两人辩议，或直接下旨',
      seal: '朝',
      art: 'bg_22_forbidden_city_hall.jpg',
      badge: ended ? '下周再朝' : govBadge,
      badgeTone: govMode === 'personal' ? 'normal' : 'alert',
      hasAlert: govMode !== 'personal',
      onClick: () => {
        fireSfx('bell', props);
        goToScreen(V4_SCREENS.COURT_DEBATE || '04_golden_hall_debate_edict', props);
      },
    },
    {
      id: 'hall_memorial',
      title: song ? '便殿 · 批阅奏折' : jiajing ? '无逸殿 · 批阅奏折' : '乾清宫 · 批阅奏折',
      desc: '看奏折、问本人，选批复或亲笔下旨',
      seal: '奏',
      art: 'bg_02_imperial_desk.jpg',
      badge: pendingMemCount > 0 ? `待批 ${pendingMemCount} 折` : '案牍清宁',
      badgeTone: pendingMemCount > 0 ? 'alert' : 'jade',
      hasAlert: pendingMemCount > 0,
      onClick: () => {
        fireSfx('scroll', props);
        goToScreen(V4_SCREENS.MEMORIAL_DESK || '02_imperial_memorial_rescript', props);
      },
    },
    {
      id: 'hall_fiscal',
      title: '户部 · 钱粮与国策',
      desc: '查钱粮、调税赋、推行新政',
      seal: '财',
      art: 'bg_17_ink_plum_master.jpg',
      badge: Number.isFinite(treasuryReported) ? formatSilverWan(treasuryReported) : '太仓度支',
      badgeTone: Number.isFinite(treasuryReported) && treasuryReported < 600000 ? 'alert' : 'normal',
      hasAlert: Number.isFinite(treasuryReported) && treasuryReported < 600000,
      onClick: () => {
        fireSfx('abacus', props);
        goToScreen(V4_SCREENS.PLUM_REFORM || '05_plum_tree_fiscal_abacus', props);
      },
    },
    {
      id: 'hall_war',
      title: '兵部 · 天下战事',
      desc: '可缩放战事沙盘、运粮犒军、征讨四方',
      seal: '兵',
      art: 'bg_09_frontier_war_scroll.jpg',
      badge: crisisCount > 0 ? `${crisisCount} 处告警` : `军心 ${armyMorale}`,
      badgeTone: crisisCount > 0 ? 'alert' : 'jade',
      hasAlert: crisisCount > 0,
      onClick: () => {
        fireSfx('drum', props);
        goToScreen(V4_SCREENS.FRONTIER_WAR || '09_nine_garrisons_war_scroll', props);
      },
    },
    {
      id: 'hall_harem',
      title: '后宫 · 佳丽与选秀',
      desc: '翻牌相约、听她的心事、钦选秀女',
      seal: '妃',
      art: 'bg_08_kunning_snow.jpg',
      badge: letters.length ? `${letters.length} 封回信` : pregnantConsort ? `${pregnantConsort.name}有喜` : `六宫 ${consorts.length} 位`,
      badgeTone: pregnantConsort ? 'normal' : 'jade',
      onClick: () => {
        fireSfx('lantern', props);
        goToScreen(V4_SCREENS.HAREM_JADE || '08_kunning_harem_jade_scroll', props);
      },
    },
    {
      id: 'hall_officials',
      title: '吏部 · 百官与科举',
      desc: '检视百官、科举取士、升降罢免',
      seal: '吏',
      art: 'bg_03_court_palace.jpg',
      badge: `在朝 ${ministerList.length} 臣`,
      badgeTone: 'normal',
      onClick: () => {
        fireSfx('scroll', props);
        goToScreen(V4_SCREENS.COURT_SCROLL || '03_six_ministries_scroll', props);
      },
    },
    {
      id: 'hall_jinyiwei',
      title: song ? '皇城司 · 察事密报' : '锦衣卫 · 厂卫密探',
      desc: '密查官员，抄没偿欠或留中示警',
      seal: '卫',
      art: 'bg_06_beijing_rubbing.jpg',
      badge: activeCases.length ? activeCases.length + ' 案待裁' : missions ? missions + ' 案在查' : (song ? '亲事官 ' : '缇骑 ') + agentsTotal + ' 人',
      badgeTone: activeCases.length ? 'alert' : 'normal',
      onClick: () => {
        fireSfx('whisper', props);
        goToScreen(V4_SCREENS.JINYIWEI_WEB || '06_jinyiwei_beijing_web', props);
      },
    },
    {
      id: 'hall_diplomacy',
      title: '鸿胪寺 · 万国邦交',
      desc: '问使臣、议援兵、开市通商',
      seal: '邦',
      sealTone: 'jade',
      art: 'bg_18_kunyu_world_map.jpg',
      badge: trips ? trips + ' 支使团在途' : vassalCount > 0 ? `藩属 ${vassalCount} 国` : '坤舆万国',
      badgeTone: 'jade',
      onClick: () => handleOpenWorldMap('world'),
    },
    {
      id: 'hall_chronicle',
      title: '史馆 · 本纪与山河',
      desc: `翻阅${dynastyName}实录、六民民情与史官拟谥`,
      seal: '史',
      art: 'bg_10_chronicle_desk.jpg',
      badge: `民心 ${popularMorale}`,
      badgeTone: popularMorale < 45 ? 'alert' : 'normal',
      hasAlert: popularMorale < 45,
      onClick: () => {
        fireSfx('scroll', props);
        goToScreen(V4_SCREENS.VERITABLE_RECORD || '10_veritable_record_armillary', props);
      },
    },
  ];

  // Partition venues cleanly into Tab 2 (后宫与内廷) & Tab 3 (出宫巡游·京师与外交)
  // Left-column clickable todo items
  const todoItems = [];
  const first = data?.courtView?.pendingMemorials?.find(personalMemorial);
  if (first) {
    todoItems.push({
      id: first.category, tone: 'joy',
      text: (first.category === 'assignment_return' ? '验收 · ' : '初任请示 · ') + first.title.replace(/[《》]/g, ''),
      onClick: () => goToScreen(V4_SCREENS.MEMORIAL_DESK, props, { memorialId: first.id }),
    });
  }
  if (pendingMemCount > (first ? 1 : 0)) {
    todoItems.push({
      id: 'todo_memorial',
      tone: 'urgent',
      text: `📄 御案有 ${pendingMemCount} 道奏折待批`,
      onClick: () => {
        fireSfx('scroll', props);
        goToScreen(V4_SCREENS.MEMORIAL_DESK || '02_imperial_memorial_rescript', props);
      },
    });
  }
  if (urgentTown) {
    todoItems.push({
      id: 'todo_war',
      tone: 'urgent',
      text: urgentTown.name + ' · ' + urgentTown.reason,
      onClick: () => {
        fireSfx('drum', props);
        goToScreen(V4_SCREENS.FRONTIER_WAR, props, { garrisonId: urgentTown.id });
      },
    });
  }
  if (letters.length) {
    const firstLetter = letters[0];
    todoItems.push({
      id: 'todo_letter', tone: 'joy',
      text: firstLetter.name + '来信 · ' + firstLetter.evening.matter.title,
      onClick: () => goToScreen(V4_SCREENS.HAREM_JADE, props, {
        subjectId: firstLetter.id, invitation: { id: firstLetter.id, tab: '心事' },
      }),
    });
  }
  if (pregnantConsort) {
    todoItems.push({
      id: 'todo_pregnant',
      tone: 'joy',
      text: `🌸 后宫喜讯：${pregnantConsort.name}有孕第${emperorLifeToCnNum(pregnantConsort.pregnancyMonths)}月`,
      onClick: () => {
        fireSfx('lantern', props);
        goToScreen(V4_SCREENS.HAREM_JADE || '08_kunning_harem_jade_scroll', props, { subjectId: pregnantConsort.id });
      },
    });
  } else if (jealousConsort) {
    todoItems.push({
      id: 'todo_jealous',
      tone: 'urgent',
      text: `🌸 后宫风波：${jealousConsort.name}醋意高涨 (${jealousConsort.jealousy})`,
      onClick: () => {
        fireSfx('lantern', props);
        goToScreen(V4_SCREENS.HAREM_JADE || '08_kunning_harem_jade_scroll', props, { subjectId: jealousConsort.id });
      },
    });
  }
  if (Number.isFinite(treasuryReported) && treasuryReported < 600000) {
    todoItems.push({
      id: 'todo_treasury',
      tone: 'urgent',
      text: `💰 国库吃紧：仅余 ${formatSilverWan(treasuryReported)}`,
      onClick: () => {
        fireSfx('abacus', props);
        goToScreen(V4_SCREENS.PLUM_REFORM || '05_plum_tree_fiscal_abacus', props);
      },
    });
  }
  if (todoItems.length === 0) {
    todoItems.push({
      id: 'todo_calm',
      tone: 'normal',
      text: ended ? '今日已退朝 · 前往暖阁召对' : '前朝清宁 · 上朝议政',
      onClick: () => {
        fireSfx('bell', props);
        goToScreen(ended ? V4_SCREENS.STAGE_AUDIENCE : V4_SCREENS.COURT_DEBATE, props);
      },
    });
  }

  return { governanceHalls, todoItems, urgentTown };
}
