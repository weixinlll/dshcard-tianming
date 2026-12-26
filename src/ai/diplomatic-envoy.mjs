import { SeededRng } from '../kernel/rng.mjs';
import { clamp } from '../kernel/invariants.mjs';
import { buildAiWorldContext, buildLifestyleDramaHint } from './context-builder.mjs';
import { buildLogicCallArgs, invokeAgentWithTimeout, extractJsonObject } from './agent-runtime.mjs';

/**
 * Kunyu Global Diplomacy AI Adjudicator (`adjudicateWorldDiplomacy`)
 * Powers `WORLD_REGION_ACTION` on the draggable/zoomable《坤舆万国全图》world map.
 */
const WORLD_POLITY_PROFILES = Object.freeze({
  joseon: { name: '朝鲜王国', rulerTitle: '汉城宗藩大臣', persona: '恭顺礼敬，然苦于建州兵锋频逼' },
  japan: { name: '日本长崎', rulerTitle: '幕府奉行', persona: '精明警觉，喜白银生丝却严防传教' },
  ryukyu: { name: '琉球王国', rulerTitle: '中山王府正使', persona: '忠诚顺服，深谙东洋南洋转口航道' },
  taiwan: { name: '台湾大员', rulerTitle: '红毛热兰遮城长官', persona: '踞大员孤城征税东海，忌惮郑氏与大明水师' },
  annam: { name: '安南交趾', rulerTitle: '升龙宣抚使', persona: '奉天朝正朔而暗怀自立，畏大明陆海两路威势' },
  siam: { name: '暹罗阿瑜陀耶', rulerTitle: '暹罗御前大库官', persona: '善用华商通市，愿借天朝威望制衡西洋船队' },
  luzon: { name: '吕宋马尼拉', rulerTitle: '西班牙驻菲总督', persona: '手握美洲白银大帆船，觊觎月港丝瓷' },
  malacca: { name: '满刺加', rulerTitle: '海峡港务总管', persona: '控马六甲咽喉，仰慕天朝宝船旧威' },
  java: { name: '爪哇巴达维亚', rulerTitle: '荷兰东印度总督', persona: '以炮舰香料垄断南洋，骄横而畏大明巨舰' },
  australia: { name: '新荷兰南方大陆', rulerTitle: '南洋拓殖船长', persona: '荒远未辟，奇珍海产丰饶而守备薄弱' },
  india: { name: '天竺果阿', rulerTitle: '葡属东印度总督', persona: '熟稔红夷火炮与泰西航海测算' },
  samarkand: { name: '撒马尔罕', rulerTitle: '河中汗国大宰相', persona: '扼丝路咽喉，珍视中华丝瓷茶马' },
  persia: { name: '波斯萨法维', rulerTitle: '伊斯法罕御前宰相', persona: '豪阔善交，愿联手夹击草原与海寇' },
  mecca: { name: '天方麦加', rulerTitle: '红海圣城谢里夫', persona: '万商云集红海，敬重中华历算礼仪' },
  cairo: { name: '埃及开罗', rulerTitle: '尼罗河行省总督', persona: '握地中海与红海转运枢纽，富甲北非' },
  malindi: { name: '麻林地', rulerTitle: '东非海港苏丹', persona: '犹记郑和宝船献麒麟佳话，礼敬大明' },
  cape_good_hope: { name: '大浪山好望角', rulerTitle: '好望角补给要塞司令', persona: '扼守东西双洋咽喉，全赖欧洲商舰补给' },
  moscow: { name: '罗刹莫斯科', rulerTitle: '沙皇东方军务大臣', persona: '方拓西伯利亚毛皮之路，忌惮天朝北疆威势' },
  ottoman: { name: '奥斯曼', rulerTitle: '高门大维齐尔', persona: '雄视三洲，自诩天子同等之西域大邦' },
  europe_west: { name: '泰西葡西', rulerTitle: '里斯本皇家使节', persona: '热衷贸易传教，敬畏天朝地大物博' },
  holland: { name: '红毛荷兰', rulerTitle: '东印度公司巴达维亚总督', persona: '擅巨舰重炮与海上商业竞逐，硬朗务实' },
  england: { name: '英吉利', rulerTitle: '伦敦东印度商团董事', persona: '急欲打破葡荷垄断，热盼与大明直接通商' },
  papal_rome: { name: '罗马教廷', rulerTitle: '远东教区宗座特使', persona: '博通天文历法几何，力求交流西学' },
  california: { name: '加利福尼亚', rulerTitle: '新西班牙北岸巡检', persona: '孤悬太平洋东岸，全靠马尼拉帆船补给' },
  mexico: { name: '新西班牙墨西哥', rulerTitle: '阿卡普尔科总督', persona: '坐拥白银铸币局，直通太平洋丝银航路' },
  brazil: { name: '伯西尔南美', rulerTitle: '南美糖港总督', persona: '盛产红木砂糖，远在南大西洋彼岸' },
  americas: { name: '新大陆银矿', rulerTitle: '波托西矿镇商长', persona: '白银如山而孤悬万里，须借帆船通商' },
});

export async function adjudicateWorldDiplomacy(
  {
    regionId,
    regionName,
    missionKind = 'explore',
    prompt = '',
    perceivedView,
    gameId = 'local',
    aiConfig = null,
  } = {},
  agent = null,
  acceptAgent = null
) {
  const cleanPrompt = String(prompt || '').trim().slice(0, 120);
  const profile = WORLD_POLITY_PROFILES[regionId] || {
    name: regionName || regionId || '海外远邦',
    rulerTitle: '远邦总督',
    persona: '敬畏大明天朝，亦精于海贸算计',
  };
  const ctx = buildAiWorldContext(perceivedView, { regionId });
  const lifestyleHint = buildLifestyleDramaHint(ctx.emperor);

  const missionLabels = {
    explore: '通使探查',
    trade: '开市互市',
    ally: '结好盟约',
    pressure: '耀武施压',
    subvert: '离间削防',
    vassalize: '遣使册封·劝降附庸',
    invade: '兴师远征·跨海征伐',
    annex: '改设大明都护府',
  };
  const mLabel = missionLabels[missionKind] || '御笔远交';
  const curNode = ctx.worldState.focusedWorldNode || {};
  const curDefense = Number(curNode.defenseStrength ?? 50);
  const curProgress = Number(curNode.campaignProgress ?? 0);
  const curAttitude = Number(curNode.attitude ?? 0);
  const curSovereignty = curNode.sovereignty || 'independent';

  if (typeof agent === 'function') {
    try {
      const system = [
        `你是《天命·山河》的「坤舆四海万国司」。天子自紫禁城向【${profile.name}】（代表人物：${profile.rulerTitle}，${profile.persona}）发出外交国书/使团（方式：${mLabel}）。`,
        cleanPrompt ? `皇帝亲笔国书/意图：「${cleanPrompt}」` : '',
        lifestyleHint ? `天子当前宫廷状态参考：${lifestyleHint}` : '',
        '请以极其生动的明代《坤舆万国全图》历史视角，演绎远邦回应、实得收益/风波与一条可选的全球暗线伏笔。全中文，严禁英文术语！',
        '严格返回纯 JSON（不要 Markdown）：',
        '{"headline":"8~18字外交回响标题","narrative":"70~180字生动描写","outcomeTier":"万国来朝|通商利市|铁血远征|犁庭扫穴|开疆拓土|不卑不亢|暗潮涌动","attitudeDelta":-25..25,"contactLevel":"heard|embassy|trade|ally|hostile","tradeActive":true|false,"sovereignty":"independent|rival_colony|ming_vassal|ming_protectorate|null","warState":"peace|at_war|truce|null","campaignProgressDelta":0..80,"defenseDelta":-25..5,"silverDelta":-120000..180000,"courtReaction":{"speaker":"代表人物","title":"头衔","line":"30~75字回话"},"effectsSummary":["..."],"foreshadowTitle":"可选暗线伏笔短名或null","foreshadowSummary":"可选伏笔简述或null"}',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await invokeAgentWithTimeout(
        agent,
        buildLogicCallArgs({
          id: `${gameId}:kunyu-diplomacy:${regionId}`,
          system,
          prompt: JSON.stringify({
            regionId,
            profile,
            missionKind,
            emperorDecree: cleanPrompt,
            digest: ctx.digest,
            focusedWorldNode: ctx.worldState.focusedWorldNode,
          }),
          aiConfig: aiConfig || perceivedView?.emperorView?.aiConfig,
        }),
        45000
      );
      const parsed = extractJsonObject(response?.text);
      if (parsed && typeof parsed.narrative === 'string' && parsed.narrative.trim().length >= 16) {
        acceptAgent?.(response);
        const attDelta = clamp(Math.round(Number(parsed.attitudeDelta) || 8), -25, 25);
        const silverDelta = clamp(Math.round(Number(parsed.silverDelta) || 0), -120000, 180000);
        const validLevels = ['unknown', 'heard', 'embassy', 'trade', 'hostile', 'ally'];
        const contactLevel = validLevels.includes(parsed.contactLevel) ? parsed.contactLevel : 'embassy';
        const tradeActive = Boolean(parsed.tradeActive);
        const validSovs = ['independent', 'rival_colony', 'ming_vassal', 'ming_protectorate'];
        const parsedSov = validSovs.includes(parsed.sovereignty) ? parsed.sovereignty : undefined;
        const validWars = ['peace', 'at_war', 'truce'];
        const parsedWar = validWars.includes(parsed.warState) ? parsed.warState : undefined;
        const campaignProgressDelta = Number.isFinite(Number(parsed.campaignProgressDelta))
          ? clamp(Math.round(Number(parsed.campaignProgressDelta)), 0, 80)
          : 0;
        const defenseDelta = Number.isFinite(Number(parsed.defenseDelta))
          ? clamp(Math.round(Number(parsed.defenseDelta)), -25, 10)
          : 0;
        const effectsSummary = Array.isArray(parsed.effectsSummary)
          ? parsed.effectsSummary.map(s => String(s).trim()).filter(Boolean).slice(0, 5)
          : [`${profile.name}态度 ${attDelta > 0 ? '+' : ''}${attDelta}`];

        return {
          regionId,
          regionName: profile.name,
          missionKind,
          attitudeDelta: attDelta,
          contactLevel,
          tradeActive,
          sphere: parsedSov === 'ming_vassal' || parsedSov === 'ming_protectorate' ? 'ming' : undefined,
          sovereignty: parsedSov,
          warState: parsedWar,
          campaignProgressDelta,
          defenseDelta,
          silverDelta,
          outcome: {
            kind: 'diplomacy',
            decreeText: cleanPrompt || `${mLabel} · ${profile.name}`,
            outcomeTier: String(parsed.outcomeTier || '万国来朝').slice(0, 16),
            headline: String(parsed.headline || `${profile.name}遣使奉表回应天朝`).trim().slice(0, 60),
            narrative: parsed.narrative.trim().slice(0, 420),
            effectsSummary: effectsSummary.join(' · '),
            courtReaction: parsed.courtReaction || {
              speaker: profile.rulerTitle,
              title: profile.name,
              line: '天朝远德泽被四海，敝邦敢不谨遵国书！',
            },
            source: 'llm',
          },
          foreshadow:
            parsed.foreshadowTitle && parsed.foreshadowSummary
              ? {
                  title: String(parsed.foreshadowTitle).trim().slice(0, 28),
                  sourceVenue: `坤舆 · ${profile.name}`,
                  seedSummary: String(parsed.foreshadowSummary).trim().slice(0, 120),
                  ownerName: profile.rulerTitle,
                  dueInDays: 2,
                  severity: 'high',
                }
              : null,
          source: 'llm',
        };
      }
    } catch {
      // Fall through cleanly to offline global diplomacy synthesizer
    }
  }

  const rng = new SeededRng(perceivedView?.meta?.seed ?? 20261225).fork(
    `kunyu:${perceivedView?.meta?.turn || 1}:${regionId}:${missionKind}:${cleanPrompt.slice(0, 16)}`
  );

  let attitudeDelta = 10;
  let contactLevel = curNode.contactLevel || 'embassy';
  let tradeActive = Boolean(curNode.tradeActive);
  let silverDelta = 0;
  let sphere;
  let sovereignty;
  let warState;
  let campaignProgressDelta = 0;
  let defenseDelta = 0;
  let outcomeTier = '万国来朝';
  let headline = '';
  let narrative = '';
  let reactionLine = '';
  let foreshadow = null;

  if (missionKind === 'invade' || /征伐|出兵|攻打|远征|踏平|奇袭|水师攻|讨伐/.test(cleanPrompt)) {
    const garrisonVals = Object.values(perceivedView?.militaryView?.garrisons || {});
    const avgGarrisonMorale = garrisonVals.length
      ? garrisonVals.reduce((sum, g) => sum + Number(g?.morale ?? 55), 0) / garrisonVals.length
      : 55;
    const empPower =
      (Number(perceivedView?.emperorView?.prestige ?? 55) + Number(perceivedView?.emperorView?.dread ?? 35)) / 2;
    const mingPower = 55 + avgGarrisonMorale * 0.45 + empPower * 0.25;
    const rawGain = clamp(Math.round(44 + (mingPower - curDefense) * 0.55 + rng.nextInt(-6, 12)), 26, 78);
    const nextProg = clamp(curProgress + rawGain, 0, 100);
    campaignProgressDelta = rawGain;
    defenseDelta = -rng.nextInt(12, 22);
    attitudeDelta = -rng.nextInt(18, 25);
    if (nextProg >= 100) {
      warState = 'peace';
      sovereignty = 'ming_vassal';
      sphere = 'ming';
      contactLevel = 'ally';
      tradeActive = true;
      silverDelta = rng.nextInt(90000, 170000);
      outcomeTier = '犁庭扫穴';
      headline = `大明王师攻克${profile.name}！城下之盟称臣纳贡！`;
      narrative = `天子兴师远征${profile.name}，水陆雄师炮火齐发，一举击溃敌军最后防线（征讨进度达 100%）！${profile.rulerTitle}出城请降，奉上战利银两与国玺，正式归入【大明朝贡势力范围】，从此岁岁纳贡称臣！`;
      reactionLine = '天朝神威难敌！敝邦愿去号称臣、永作大明藩属，只求陛下息兵安民！';
    } else {
      warState = 'at_war';
      contactLevel = 'hostile';
      silverDelta = -rng.nextInt(45000, 95000);
      outcomeTier = '铁血远征';
      headline = `大明水陆雄师进逼${profile.name}，战线推进至 ${nextProg}%！`;
      narrative = `大明远征舰队与精锐营兵直扑${profile.name}！激战数旬，击毁其沿海炮台与前哨（守备 ${defenseDelta}），战果推进至 ${nextProg}%！再遣大军乘胜追击即可破城称臣，或可顺势勒令其纳表为附庸。`;
      reactionLine = '大明竟真敢兴兵万里而来？！传令死守要塞，急向盟邦求援！';
      foreshadow = {
        title: `${profile.name}前线捷报与军需急催`,
        sourceVenue: `坤舆 · ${profile.name}`,
        seedSummary: `远征军已在${profile.name}站稳脚跟（战局 ${nextProg}%），敌军残部犹在顽抗，可继续推进一举破城。`,
        ownerName: '远征水师提督',
        dueInDays: 2,
        severity: 'high',
      };
    }
  } else if (missionKind === 'vassalize' || /册封|附庸|称臣|归顺|藩属|纳贡/.test(cleanPrompt)) {
    const canSubjugate =
      curSovereignty === 'ming_vassal' ||
      curProgress >= 65 ||
      curAttitude >= 38 ||
      curDefense <= 36;
    if (canSubjugate) {
      sovereignty = 'ming_vassal';
      sphere = 'ming';
      warState = 'peace';
      contactLevel = 'ally';
      tradeActive = true;
      attitudeDelta = rng.nextInt(10, 18);
      silverDelta = rng.nextInt(55000, 120000);
      outcomeTier = '万国来朝';
      headline = `敕封${profile.name}为大明藩属！版图声威再扩四海！`;
      narrative = `天子颁下金印诰命赴${profile.name}！${profile.rulerTitle}感怀天威与通商之利，北面叩首受封，正式成为【大明附庸藩属】！即日起${profile.name}划入大明势力范围，每季自动向太仓缴纳藩属岁贡白银！`;
      reactionLine = '臣谨奉大明正朔与金印册封，世世修贡，永为天朝屏藩！';
    } else {
      attitudeDelta = rng.nextInt(-4, 6);
      defenseDelta = -5;
      silverDelta = -25000;
      outcomeTier = '不卑不亢';
      headline = `${profile.name}尚存观望，未肯轻受册封（需先增好感或兴兵削防）`;
      narrative = `天使持诏宣谕${profile.name}称臣，然${profile.rulerTitle}自恃城坚兵厚（守备 ${curDefense}、当前态度 ${curAttitude}），婉辞称臣，仅设宴款待天使。建议先「结好盟约」提至态度 ≥ 38，或「离间削防 / 兴师远征」挫其锐气后再行册封！`;
      reactionLine = '大明礼仪之邦我等素所敬仰，但称臣纳贡事关国体，容后再议！';
    }
  } else if (missionKind === 'annex' || /都护府|直辖|吞并|设省|改土/.test(cleanPrompt)) {
    const canAnnex = curSovereignty === 'ming_vassal' || curProgress >= 75 || curDefense <= 26;
    if (canAnnex) {
      sovereignty = 'ming_protectorate';
      sphere = 'ming';
      warState = 'peace';
      contactLevel = 'ally';
      tradeActive = true;
      attitudeDelta = -6;
      silverDelta = -65000;
      outcomeTier = '开疆拓土';
      headline = `于${profile.name}正式置「大明都护府」！海外赤金版图确立！`;
      narrative = `陛下力排众议，在${profile.name}正式设立大明都护府，派驻总兵官与市舶提举，直接接管港口关税与矿脉！虽初期开府耗费军资，但此后该地每季贡银翻倍，成为大明经略四海的铁血桥头堡！`;
      reactionLine = '从今而后，此间关隘港埠皆悬大明龙旗，万商辐辏不敢犯禁！';
    } else {
      attitudeDelta = -10;
      silverDelta = -30000;
      outcomeTier = '暗潮涌动';
      headline = `${profile.name}守备尚存，强设都护遇阻（须先攻破或纳为附庸）`;
      narrative = `欲于${profile.name}直设都护府，然当地军政未服（战局 ${curProgress}%、守备 ${curDefense}），须先兴师推进战局至 75% 以上，或先册封为大明附庸后再改土设府！`;
      reactionLine = '天朝未克我城而欲置官管辖，岂非轻视敝邦将士？！';
    }
  } else if (missionKind === 'subvert' || /离间|策反|细作|禁运|瓦解/.test(cleanPrompt)) {
    defenseDelta = -rng.nextInt(14, 22);
    attitudeDelta = -rng.nextInt(6, 12);
    silverDelta = -35000;
    outcomeTier = '暗潮涌动';
    headline = `锦衣海商暗线策反成功！${profile.name}防务大乱（守备 ${defenseDelta}）`;
    narrative = `大明密使潜入${profile.name}，重金结交当地土酋与失意商帮，散布流言离间其守军与泰西宗主！敌城内讧渐起、防务陡降，此刻无论是乘势劝降还是出兵远征皆事半功倍！`;
    reactionLine = '城中竟有细作勾结华商作乱？速闭城门清查奸细！';
  } else if (missionKind === 'trade' || /商|银|丝|瓷|茶|货|贸易|互市/.test(cleanPrompt)) {
    attitudeDelta = rng.nextInt(10, 18);
    contactLevel = 'trade';
    tradeActive = true;
    silverDelta = regionId === 'luzon' || regionId === 'americas' ? 115000 : regionId === 'japan' || regionId === 'holland' ? 85000 : 65000;
    outcomeTier = '通商利市';
    headline = `${profile.name}欣然开市，大帆船番银驶向月港！`;
    narrative = `大明国书乘季风抵至${profile.name}！${profile.rulerTitle}见天朝准予丝绸、景德瓷与武夷茶互市，喜出望外，立遣满载白银与奇器的商船护送回航，太仓商路顿开！${cleanPrompt ? `（回应圣谕：「${cleanPrompt.slice(0, 26)}」）` : ''}`;
    reactionLine = '愿与大明皇帝永保商航！下季季风一到，双倍番银即刻起航！';
  } else if (missionKind === 'ally' || /盟|联|夹击|助|聘|火炮|历/.test(cleanPrompt)) {
    attitudeDelta = rng.nextInt(14, 22);
    contactLevel = 'ally';
    tradeActive = true;
    silverDelta = regionId === 'india' || regionId === 'papal_rome' ? -35000 : 40000;
    outcomeTier = '万国来朝';
    headline = `${profile.name}与大明结定远洋盟约，西学奇器渐入神州！`;
    narrative = `天子「${cleanPrompt || '协和万邦、互通有无'}」国书令${profile.name}朝野动容！${profile.rulerTitle}特奉上精铜星盘、火炮图谱与方物重礼，誓与大明互为声援、牵制四方海寇与强敌！`;
    reactionLine = '天朝既有万里气魄，敝邦愿派巧匠随使赴京效力！';
    foreshadow = {
      title: `${profile.name}远洋特使抵港`,
      sourceVenue: `坤舆 · ${profile.name}`,
      seedSummary: `${profile.name}已答应遣使携带珍奇火器图谱或白银航海赴华，不日将抵月港引发朝野激辩。`,
      ownerName: profile.rulerTitle,
      dueInDays: 2,
      severity: 'medium',
    };
  } else if (missionKind === 'pressure' || /压|打|舰|炮|战|罚|逐|威/.test(cleanPrompt)) {
    attitudeDelta = rng.nextInt(-18, -8);
    contactLevel = attitudeDelta <= -14 ? 'hostile' : 'heard';
    silverDelta = rng.chance(0.55) ? 75000 : 0;
    outcomeTier = '暗潮涌动';
    headline = `大明耀武${profile.name}，远邦震栗亦暗生戒备！`;
    narrative = `天朝严旨「${cleanPrompt || '谨守航界、勿扰东海商旅'}」传抵${profile.name}！${profile.rulerTitle}虽惊惧大明天威、${silverDelta > 0 ? '连夜缴纳罚银赔礼，' : '口头收敛锋芒，'}然暗地里亦加紧修筑炮台、拉拢他国舰队以待变局。`;
    reactionLine = '我等暂退三舍……但大洋辽阔，来日方长，请皇帝好自为之！';
    foreshadow = {
      title: `${profile.name}暗聚战船图谋报复`,
      sourceVenue: `坤舆 · ${profile.name}`,
      seedSummary: `受天朝施压后，${profile.name}暗中整备舰队并试探东南海防，数日后或有海上急报。`,
      ownerName: profile.rulerTitle,
      dueInDays: 2,
      severity: 'high',
    };
  } else {
    attitudeDelta = rng.nextInt(6, 12);
    contactLevel = 'embassy';
    silverDelta = curNode.fogLevel === 'fogged' ? -25000 : 25000;
    outcomeTier = '破雾开海';
    headline = `大明远洋宝船破雾抵${profile.name}！虚实军力与海图全数探明！`;
    narrative = `奉天子命遣宝船舰队乘季风劈波斩浪，首次冲破未知海雾抵达${profile.name}！${profile.rulerTitle}惊见大明巨舰云帆蔽日，以礼延见。舰队详绘周边海道、测得当地守备军力（${curDefense}）与所属势力虚实，并顺势打探出邻邦风闻！`;
    reactionLine = '早就听闻东方大明有郑和宝船之威，今日果见天朝巨舰破浪而来！';
  }

  const effectsList = [
    `${profile.name}态度 ${attitudeDelta > 0 ? '+' : ''}${attitudeDelta}`,
    campaignProgressDelta > 0 ? `征讨推进 +${campaignProgressDelta}%` : '',
    defenseDelta < 0 ? `敌军守备 ${defenseDelta}` : '',
    sovereignty === 'ming_vassal' ? '✦ 晋为大明附庸藩属' : sovereignty === 'ming_protectorate' ? '✦ 置大明都护府' : '',
    silverDelta > 0 ? `太仓进项 +${(silverDelta / 10000).toFixed(1)}万两` : silverDelta < 0 ? `军资使费 ${(silverDelta / 10000).toFixed(1)}万两` : '',
    tradeActive ? '已开通远洋互市' : '',
  ].filter(Boolean);

  return {
    regionId,
    regionName: profile.name,
    missionKind,
    attitudeDelta,
    contactLevel,
    tradeActive,
    sphere,
    sovereignty,
    warState,
    campaignProgressDelta,
    defenseDelta,
    fogLevel: 'known',
    silverDelta,
    outcome: {
      kind: 'diplomacy',
      decreeText: cleanPrompt || `${mLabel} · ${profile.name}`,
      outcomeTier,
      headline,
      narrative,
      effectsSummary: effectsList.join(' · '),
      courtReaction: {
        speaker: profile.rulerTitle,
        title: profile.name,
        line: reactionLine,
      },
      source: 'offline_kunyu',
    },
    foreshadow,
    source: 'offline_kunyu',
  };
}
