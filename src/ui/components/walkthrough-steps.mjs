// Earlier targets win when a child panel opens over its parent. Every step uses the actual control.
const WALK_INTERVIEW = [
  ['appoint', '由你定夺', '用印再花 1 精力。下月留意御案的初任请示。想比较别人可点「再作斟酌」。'],
  ['interview', '先听听这位怎么答', '可修改问题，面询耗 1 精力。也可以换个人，或追问只拨一半怎么办。'],
  ['consider', '看过回答，再选人', '点这里预览任用结果。比较其他人选时，问答会按人保留。'],
  ['.tm-rite-issue', '核对人选', '核对姓名，确认后下月可在御案看第一件请示。'],
];

const WALK_LESSONS = {
  exam: [...WALK_INTERVIEW, ['.tm03-exam-btn', '先看三份策论', '开卷免费。看完可以单独面询，或亲自出题。']],
  select: [...WALK_INTERVIEW, ['pageant', '去御苑面选', '点击人像比较性情，选好再决定是否册封。']],
  spy: [
    ['investigate', '派人暗查', '点这里即立案，耗 1 精力。每月推进查证，密费越足，查得越快。'],
    ['.tm06-action-stack button:enabled', '决定怎么结案', '留中、抄没与革职只能选一项。点一下先看后果。'],
    ['.tm06-target-node', '看看另一位官员', '当前案件的进度在右侧，选人后可查阅他的密档。'],
  ],
  chapter: [
    ['archive', '已记入御录', '展开本议可看原话和得失。继续理政后，还能从御案批复回折。'],
    ['return', '回到这道急奏', '御录保留了历次决定。回到御前，接着听大臣的意见。'],
    ['seal', '核对这道批法', '可以先留一句朱批。点这里看最后的代价，仍能返回改选。'],
    ['recommend', '大臣建议这一项', '点这项就能准备采纳。下面写着得失，你也可以选另一项。'],
    ['ask', '先听一位大臣', '点这里问他，首问 1 精力，含两次追问。可自己写问题，或点人名换人。'],
    ['choice', '选一种批法', '先比一比各项的花费与后果。选中后才会出现「核对用印」。'],
    ['consult', '先听当事人的说法', '点这里换到这位大臣，再问他有什么办法。'],
  ],
  court: [
    ['adopt', '听完，怎样采纳？', '核准前先看左边的花费和结果。点这里进入确认页，也可以继续问。'],
    ['question', '请户部谈谈军饷', '点一下即问，首问 1 精力，含两次追问。也能选「两臣辩议」听两种主张。'],
    ['agenda', '换一件事问', '这条答复没有可直接办理的方案。回到议题，选一件事问大臣。'],
    ['throne', '先回到临轩听政', '在这里选议题、听答复，再决定是否采纳。'],
  ],
  audience: [
    ['adopt', '这条建议可以办', '点「施行」核对花费。若想省钱，还能在下方续问一句。'],
    ['ask', '把问题交给他', '问题可以改，会谈 1 精力含两次追问。能落实的办法会出现在答话上方。'],
    ['compose', '问一件具体的事', '试着问“哪一镇最缺粮，要送多少？”也能接着上次的话追问。'],
  ],
  desk: [
    ['approve', '看朱批，再核对', '点批红会列出这道旨意的代价。确认后耗 1 精力，此折归档。'],
    ['option', '先选一种批法', '左页是原奏，右页列出不同后果。点一项预览朱批，随时可换。'],
    ['.tm02-topbar-meta select', '换一道可办的折子', '这一折暂时办不了。点这里看其他奏折，或等下周再办理。'],
  ],
  war: [
    ['attack', '哨报只对本月有用', '点这里先看胜算与消耗。出击会有伤亡，也可以在下方改选驻防。'],
    ['use-order', '按主将的建议办', '点「依议下令」核对驻地与月末损益。也可以另选下面三策。'],
    ['ask', '问主将守哪座城', '首问 1 精力，含两次追问。敌压达到 75 且未休兵时，守城可免遭袭。'],
    ['plan', '选一策，先看结果', '守城防袭，屯田添粮，探哨提高下月战力。三策共用本区一次军令。'],
    ['general', '打开军议，先听主将', '红旗是当前驻地。点这里召将，也可点地图上的城镇换地方。'],
    ['deployed', '本区军令已定', '本月可以另行运粮。月末看军报，下月再问主将上回战果。'],
  ],
  foreign: [
    ['draft', '把条件写进国书', '点这里带回使臣的提议。国书还能改，确认派遣才花银。'],
    ['ask', '先问能换来什么', '首问 1 精力，含两次追问。使臣会说出所需盘缠、行程和对方的条件。'],
    ['send', '核对使费与行程', '可以修改国书。确认派遣后，从月报看使团何时抵达。'],
    ['envoy', '召见这里的使臣', '先听对方开价。你也能直接选方略，自拟国书。'],
    ['.tm-envoy-routes button', '选一件外交事务', '选协防、通商或探访。每项下面都有开支和行程。'],
    ['.tm-envoy-routes select', '选一个出使地点', '选好之后点召见使臣，谈条件再派人。'],
    ['world', '打开万国舆图', '各国的使务和在途使团都在这里。'],
  ],
  week: [
    ['.tm11-footer-btn.sleep', '办完再安寝', '安寝会用完本周余下的时间，下一周精力回满。第四周安寝后出月报。'],
    ['.tm-return-seal', '准备退朝', '确认后本周不能再上朝。回宫仍能批折、召见和调兵，安寝才会推进一周。'],
  ],
  palace: [
    ['.tm-night-confirm', '看清约定再赴约', '上方可以换人、换事或听她的心事。留话可选，赴约耗 1 精力。'],
    ['note', '写下今晚的约定', '自由相约需要留话，例如“陪朕去湖边放盏灯”。'],
    ['.tm-night-list button, .tm-night-letter button', '由你来选今晚的事', '选一项看她的反应和代价。点上方的心事还能听她的请求。'],
    ['.tm-tablet', '点一张牌，看看邀约', '选谁都可以，也能随缘抽签。重选免费，赴约才耗精力。'],
    ['flip', '先看看有哪些人', '点「翻牌子」看六宫邀约。看牌和换人都免费。'],
  ],
  private: [
    ['speak', '宣谕后看她的回应', '开场已含两次追问。答话下面会写明变化，还可以接着追问。'],
    ['.tm12-replies button', '选一句回应', '点一下只是填进输入框。改成自己的话，满意后再宣谕。'],
    ['compose', '写下想说的话', '可以问她上次的承诺，或者写一句动作和神态。'],
  ],
  budget: [
    ['.tm05-collection[open] summary', '对照下方的田赋与军饷', '田赋超过上限也收不上来。军饷 60 是足额，调节预算会耗 1 精力。'],
    ['.tm05-collection summary', '先看本朝能收多少税', '点开看税收受什么限制，以及可以推行哪些新政。查阅免费。'],
  ],
  saved: [
    ['record', '已办妥，查本周纪年', '点这里看刚才的决定与钱粮变化。要等月末的事情，再到月报里看。'],
    ['.tm-guide-bar strong', '已办妥', '在「新手入门」里选「回看这一周」，能查原话和结果。'],
  ],
};

export function walkStep(root, lesson, context) {
  const modal = Array.from(root.querySelectorAll('.tm-modal-backdrop')).at(-1);
  const panel = modal || root.querySelector('.tm-dispatch,.tm-night,.tm-rite') || root;
  const find = (container, choices) => {
    for (const [key, title, hint] of choices) {
      const selector = key.startsWith('.') ? key : '[data-teach="' + key + '"]';
      for (const target of container.querySelectorAll(selector)) {
        if (!target.disabled && target.getClientRects().length) return { target, title, hint };
      }
    }
  };
  if (modal) {
    if (context.dream) return find(modal, [
      ['.tm-modal-title', '新一周开始了', '精力已经回满。可以上朝，也可以先回宫看本周待办。'],
    ]);
    return find(modal, [
      ['review', '最后由你决定', '确认后才会执行。想换个办法就点「返回再想想」，取消不耗精力。'],
      ['.tm-reign-book details[open] summary', '这里记着当时的决定', '点标题收起或展开，可以切换周次。有召见按钮时，可以找当事人接着问。'],
      ['.tm-reign-book details summary', '展开这件事', '点开看当时的问答、批法和实际变化。'],
      ['.tm-reign-book nav button', '按周查阅', '点周次切换。这周办过的事会依次记在右边。'],
      ['.tm-modal-title', context.report ? '月报到了' : '看看刚才发生了什么',
        context.report ? '先看钱粮与战报。军情和使团下方可以追问当事人。' : '读完回执后收卷。下次打开「新手入门」可回看这一周。'],
    ]);
  }
  if (context.busy) return find(root, [['away', '正在等回话', '可以先去办别的。等回话送达，点「查看」回到这里。']]);
  if (context.exhausted && panel !== root) return find(panel, [
    ['header button:last-child', '本周精力用完了', '回到上一页，再回宫安寝。下周可以接着办理。'],
  ]);
  if (context.exhausted && !['week', 'saved', 'budget', 'journal'].includes(lesson)) {
    return find(root, [['archive', '已记入御录', '回到理政后可以安寝，下一周继续。'], ['back', '本周精力用完了', '返回理政后，点「回宫安寝」恢复精力。'],
      ['rest', '本周精力用完了', '建议回宫安寝，下一周精力回满。已办的事可以从纪年查看。']]);
  }
  return find(panel, WALK_LESSONS[lesson] || []);
}
