import { personalMemorial } from '../../kernel/order-terms.mjs';
import { createFirstWeek, createProgressPanel } from './first-week.mjs';
import { V4_SCREENS } from '../contracts.mjs';

const SCREEN_GUIDES = {
  [V4_SCREENS.COURT_DEBATE]: ['奉天殿早朝', '问策听利弊，联席听两臣辩议，下旨才执行', '点今日议题，或在下方直接问。选「听两臣辩议」可听两种主张，点「召入暖阁」可私下追问。对照用度，点核准再确认用印。', '点「当廷批奏」逐折裁决，或在「六部司务」直接调钱粮、援边军。退朝回宫后可安排本周余下行程。'],
  [V4_SCREENS.MEMORIAL_DESK]: ['御案批红', '先读原奏和票拟，再选一份批复', '点批法看代价，有疑问就问本人，回阅原折后点「批红」。也能另拟朱批。', '点左上折名可换折，手书草稿分折保留。复命时可问本人「不加银」的办法，补议会写回原折。'],
  [V4_SCREENS.COURT_SCROLL]: ['内阁六部', '点官员画像查看履历和政绩', '先看官职、忠诚和所属党派，再决定是否调任。要听本人解释，可单独召对。', '朝中乏人时点「诏开恩科」，对照三份策论或亲自出题，选出状元后可在此任命。'],
  [V4_SCREENS.PLUM_REFORM]: ['户部钱粮', '拨珠看利弊，月末结算。点梅枝选国策', '点「减赋赈灾」可让流民归农。军饷 60 为足额，少拨会添欠，超出部分优先偿旧欠。', '点击树上的国策查看前置条件和开支，满足条件后颁行。下月查看推行进度。'],
  [V4_SCREENS.JINYIWEI_WEB]: ['厂卫密档', '先选人，再派缇骑暗查', '月报可直达密档。抄没先偿欠，留中换效力，同一案只能用一次。', '想核对户部账目，可先做「突击查账」。'],
  [V4_SCREENS.STAGE_AUDIENCE]: ['暖阁召对', '向一位臣子或宫眷追问', '点「换召臣妃」选人，下方输入问话。前文只显示此人的召对记录。', '右上方列出可办的政令。读清金额与去向，点「施行」核对后确认，每条只能批准一次。'],
  [V4_SCREENS.HAREM_JADE]: ['后宫玉牒', '点「翻牌子」挑人，也可随缘抽签', '重选免费。选一件想做的事，或选「随心相约」亲笔留话，赴约耗 1 点精力。', '点「她的心事」定下主意，安寝后从待办拆回信。选新人点「钦选秀女」。'],
  [V4_SCREENS.FRONTIER_WAR]: ['九边战事', '选战区，核对军令，月末看军报', '守城免袭，屯田添粮，探哨让下月出战更有把握。点地图上的城镇可换驻地、问主将。每月每个战区驻防和出击只能选一项。点「整军备战」可另行募兵、练兵和犒军。', '辽东可请朝鲜协防。急援下月到，守三个月。盟约两个月后到，守半年。'],
  [V4_SCREENS.VERITABLE_RECORD]: ['本纪史册', '翻阅前卷，追查本月得失', '每月结算后查看政令、民情和战事记录。右页可对照各项国势。', '点「史官拟谥」查看史官对当前治绩的评议。'],
  [V4_SCREENS.INK_MAP]: ['山河舆图', '拖动缩放，点地名查看当地情况', '在坤舆万国点使务或选地名，先问使臣，再核对盘缠和航期。', '签发国书才会扣银。使团抵达后，从月报追问结果。'],
  [V4_SCREENS.AFTER_COURT]: ['紫禁城', '从左侧要务进入待办事项', '紫禁理政处理朝事，后宫与内廷安排私晤，出宫巡游探索京师与海外。密召聊天可以直接点名。', '安寝推进一周并恢复精力。每月四周，第四周安寝后结算。跳过余下周数会直接出月报。'],
  [V4_SCREENS.AI_THEATER]: ['私晤对话', '选语气，写下你要说的话', '点建议回应可填入输入框，修改后再宣谕。也可以自由追问上次的承诺。', '答话下方列出实际变化。涉及钱粮时，点「核对用度」后可决定是否办理。续写、重写和润色只改答话，起驾回宫结束会面。'],
};

export function createPlayGuide(React, ImperialScrollModal, audio) {
  const h = React.createElement;
  const FirstWeek = createFirstWeek(React, ImperialScrollModal);
  const ProgressPanel = createProgressPanel(React);
  return function PlayGuide({ welcome: firstVisit, onWelcomeClose, onCouncil, onTour, pendingKind, GameControls, revision, onExit, onSetup, screen, data, onSettings, muted, onMute, onNavigate, onOpenSelection, onOpenJournal, busy }) {
    const [open, setOpen] = React.useState(false);
    const [learning, setLearning] = React.useState(false);
    const [welcome, setWelcome] = React.useState(firstVisit);
    const guide = SCREEN_GUIDES[screen];
    if (!guide) return null;
    const [title, lead, first, next] = data.meta.scenarioId === 'song_1140' ? guide.map(text => text
      .replaceAll('奉天殿', '垂拱殿').replaceAll('紫禁城', '临安行在').replaceAll('内阁', '都堂')
      .replaceAll('缇骑', '亲事官').replaceAll('厂卫', '皇城司').replaceAll('九边', '江淮').replace('辽东可请朝鲜协防', '京西可请高丽牵制金军')) :
      data.meta.scenarioId === 'ming_1582' ? guide.map(text => text.replace('辽东可请朝鲜协防', '蓟镇可请朝鲜协防')) :
      data.meta.scenarioId === 'ming_1542_jiajing' ? guide.map(text => text.replace('奉天殿', '无逸殿').replace('九边战事', '东南海防').replace('辽东可请朝鲜协防', '浙江可请朝鲜海哨通报倭踪')) : guide;
    const levels = audio.getState();
    const volume = (label, value, change) => h('label', { className: 'tm-guide-level' },
      label, h('input', {
        type: 'range', min: 0, max: 100, defaultValue: Math.round(value * 100),
        'aria-label': label, onInput: e => change(Number(e.target.value) / 100),
      })
    );
    const week = data.emperorView?.weekOfMonth || 1;
    const count = data.courtView?.pendingMemorials?.length || 0;
    const { AFTER_COURT, COURT_DEBATE, MEMORIAL_DESK, COURT_SCROLL, HAREM_JADE, FRONTIER_WAR,
      PLUM_REFORM, INK_MAP, JINYIWEI_WEB, STAGE_AUDIENCE, AI_THEATER, VERITABLE_RECORD } = V4_SCREENS;

    const initial = data.courtView?.pendingMemorials?.find(personalMemorial);
    const arrears = Math.round((data.fiscalView?.arrearsReported || 0) / 1000) / 10;
    const hints = {
      [COURT_DEBATE]: data.meta.turn === 1 && !data.courtView.morningCourtLog?.length
        ? '初次登基？点「新手入门」跟着走一遍问策、批折和月报。' : '退朝后下周再开朝会。可先查账、召见或批折。',
      [AFTER_COURT]: '第' + week + '周 · ' + (week === 4 ? '安寝后呈上本月奏报' : '安寝可恢复精力，推进到下一周'),
      [MEMORIAL_DESK]: count ? '待批 ' + count + ' 折 · ' + lead : '本月已阅毕，可回宫安排行程',
      [FRONTIER_WAR]: '点城镇比较守城、屯田和探哨。问策耗 1 点精力，核准后才下令。',
      [PLUM_REFORM]: '欠饷 ' + arrears + ' 万两 · ' + lead,
      [JINYIWEI_WEB]: (data.meta.scenarioId === 'song_1140' ? '亲事官已派 ' : '缇骑已派 ') + (data.espionageView?.agentsActive || 0) + ' 人 · ' + lead,
    };
    const links = {
      [AFTER_COURT]: count && [initial ? (initial.category === 'assignment_return' ? '查看复命' : '查看初任请示') : '批奏折 · ' + count, MEMORIAL_DESK],
      [COURT_DEBATE]: ['查看钱粮', PLUM_REFORM],
      [INK_MAP]: ['调兵运粮', FRONTIER_WAR],
      [VERITABLE_RECORD]: count && ['阅奏折', MEMORIAL_DESK],
      [PLUM_REFORM]: ['查边饷', FRONTIER_WAR],
    };
    const action = links[screen];
    const selection = screen === COURT_SCROLL ? 'exam' : screen === HAREM_JADE ? 'palace' : '';
    return h(React.Fragment, null,
      h('nav', { className: 'tm-guide-bar', 'aria-label': '本页指引' },
        h('strong', null, title),
        screen !== AFTER_COURT && screen !== VERITABLE_RECORD && h('button', {
          type: 'button', title: '查看生平纪年', 'data-teach': 'record', onClick: () => onOpenJournal(0),
        }, '第' + week + '周纪年'),
        h('b', { style: { color: data.emperorView.energy <= 1 ? '#ffb29b' : '#f3d59d', whiteSpace: 'nowrap' },
          title: '会谈 1 点含两次追问，批折或出行各花 1 点。安寝恢复精力。' },
          '精力 ' + data.emperorView.energy + '/' + data.emperorView.maxEnergy,
          h('em', { className: 'tm-guide-energy-note', style: { fontStyle: 'normal' } }, ' · 每事 1 点')),
        data.emperorView.energy === 0 && screen !== AFTER_COURT && !data.emperorView.activeScene &&
          h('button', { type: 'button', 'data-teach': 'rest', onClick: () => onNavigate(AFTER_COURT) }, '回宫安寝'),
        h('span', null, data.chapter?.due && screen === COURT_DEBATE ? data.chapter.topic : hints[screen] || lead),
        data.chapter && !data.emperorView.activeScene && h('button', {
          type: 'button', disabled: busy, onClick: onCouncil, title: data.chapter.topic,
          style: data.chapter.due ? { background: '#852f21', color: '#fff4ce' } : undefined,
        }, data.chapter.due ? '御前急奏' : '御录与时令'),
        action && h('button', {
          type: 'button', disabled: busy, onClick: () => onNavigate(action[1],
            action[1] === MEMORIAL_DESK && initial ? { memorialId: initial.id } : screen === COURT_DEBATE ? { returnCourt: {} } : null),
        }, action[0]),
        selection && h('button', { type: 'button', disabled: busy, onClick: () => onOpenSelection(selection) },
          selection === 'exam' ? '亲阅试卷' : '御苑面选'),
        h('button', { type: 'button', onClick: () => { onTour(null); setLearning(true); } }, '新手入门'),
        h(ProgressPanel, { busy, pendingKind, GameControls, revision, onExit, onSetup }),
        h('button', { type: 'button', onClick: () => setOpen(true), title: '玩法、AI 与音量' }, '指引')
      ),
      (learning || welcome) && h(FirstWeek, { data, screen, onNavigate, onCouncil, onTour, onOpenJournal, onClose: () => { if (welcome) onWelcomeClose(); setLearning(false); setWelcome(false); }, firstOpen: welcome }),
      open && h(ImperialScrollModal, {
        open, title, subtitle: lead, badgeText: `第${week}周 · 待批${count}折`,
        primaryLabel: '继续', onClose: () => setOpen(false),
        extraAction: h('button', {
          type: 'button', className: 'tm-lacquer-btn',
          onClick: () => { setOpen(false); onSettings(); },
        }, 'AI 设置'),
      },
      h('p', null, first),
      h('p', null, next),
      h('div', { className: 'tm-guide-mixer' },
        volume('背景古乐', levels.bgmVolume, audio.setBgmVolume),
        volume('操作音效', levels.sfxVolume, audio.setSfxVolume),
        h('button', { type: 'button', className: 'tm-lacquer-btn', onClick: onMute }, muted ? '恢复声音' : '全部静音')
      ))
    );
  };
}
