(() => {
  'use strict';

  // All art, copy and level data live here. Only the host handles input and audio.
  const ink = '#173951', teal = '#096d71', cream = '#fff9dc', white = '#fffefa';
  const gold = '#ffce52', coral = '#ed6544', leaf = '#52b66f', wood = '#955331';
  const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
  const rect = (x,y,w,h,c,r=0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
  const oval = (x,y,a,b,c) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${c}"/>`;
  const dot = (x,y,r,c) => oval(x,y,r,r,c);
  const path = (d,c,stroke='none',w=0) => `<path d="${d}" fill="${c}" stroke="${stroke}" stroke-width="${w}"/>`;
  const line = (d,c,w=2) => path(d,'none',c,w);
  const text = (x,y,t,size=16,c=ink) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="800" fill="${c}">${t}</text>`;
  const at = (x,y,art,s=1,angle=0) => `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${s})">${art}</g>`;
  const svg = (h,title,art,w=420) => `<svg viewBox="0 0 ${w} ${h}" width="100%" role="img" aria-label="${title}" style="display:block;border-radius:13px" stroke-linejoin="round" stroke-linecap="round">${art}</svg>`;
  const scene = (speech,art,info) => `<div class="ip-scene"><div lang="en" style="font-size:clamp(16px,2.1vw,20px);line-height:1.35;font-weight:750;margin:0 0 9px">${speech}</div>${art}<div class="ip-note" style="margin-top:7px">${info}</div></div>`;
  const waves = (h) => rect(0,0,420,h,'#52cddd') + repeat(7,i => repeat(6,j =>
    line(`M${j*81-29+(i%2)*32} ${i*39+13}q6 5 12 0t12 0`,'#a6f3f4',3)));
  const sky = (h) => rect(0,0,420,h,'#8ce4fa') + dot(360,37,26,'#fff6b7') + dot(360,37,21,gold) +
    repeat(3,i => at(45+i*123,25+(i%2)*15,rect(-34,0,68,13,white,7)+dot(-7,-1,14,white)+dot(9,2,10,white),i===1?.72:1));
  const palm = path('M-6 19Q2 5 -2 -14L3 -13Q7 2 3 19Z','#b97640') +
    path('M0 -11Q-14 -28 -24 -8Q-9 -13 0 -9Q-20 -9 -15 6Q-8 -5 1 -9Q8 -3 16 4Q18 -10 3 -12Q17 -14 24 -9Q14 -27 2 -14Q4 -23 -7 -26Z','#148358') +
    path('M0 -11Q-5 -28 -19 -22Q-6 -17 0 -11Q10 -27 20 -20Q10 -19 0 -11','#6ccd54') + dot(-2,-9,3,wood) + dot(4,-10,3,wood);
  const hut = (color) => rect(-18,-6,36,23,cream,3)+rect(-5,3,10,14,wood,2)+rect(8,1,7,7,'#50bccc',1)+
    path('M-23 -4L-11 -19H11L23 -4Z',color)+line('M-21 -3H21',wood,3)+line('M-9 -16H7',white,1.5);
  const boat = path('M-23 6H23L15 16H-15Z',coral)+line('M-21 7H21',white,3)+line('M0 -23V5',wood,2)+
    path('M-2 -21L-19 2H-2ZM3 -17V2H18Z',cream);
  const face = (x,y) => at(x,y,dot(-5,0,2,ink)+dot(5,0,2,ink)+line('M-3 4Q0 8 3 4',ink,1.6));
  const person = (i) => {
    const skin = ['#ffc287','#b96f49','#ffd5a6','#e49962'][i%4];
    const shirt = [coral,'#7363bd',teal,'#dc6c9e'][i%4];
    return rect(-15,2,30,28,shirt,11)+path('M-7 5L0 14L7 5',cream)+
      dot(0,-8,18,'#522e32')+dot(0,-6,15,skin)+path('M-16 -8Q-17 -27 1 -24Q18 -23 16 -7Q9 -10 5 -17Q-2 -10 -16 -8','#522e32')+
      face(0,-6)+rect(-18,-23,36,6,shirt,3)+rect(-12,-31,24,10,shirt,5)+rect(-8,-27,12,2,cream,1);
  };
  const numbers = ['zero','one','two','three','four','five','six','seven','eight','nine'];
  const action = (id,label,p) => ({id,label,p});
  const win = (message,say) => ({win:true,message,say});
  const say = (message,speech) => ({message,say:speech});

  // A rejected move leaves the last useful undo point intact. Each session owns its history.
  function session(duo, state, game) {
    const history = [];
    let won = false;
    function actions() {
      const list = typeof game.actions === 'function' ? game.actions() : game.actions;
      return list.map(a => {
        const copy = {...a};
        if (!duo) delete copy.p;
        return copy;
      });
    }
    return {
      goal:game.goal, roles:game.roles, voice:game.voice, view:game.view, actions,
      hint:() => won ? '任务完成，可以挑战下一关。' : game.hint(),
      act(id,player) {
        if (won) return '任务已完成。';
        const a = actions().find(item => item.id === id);
        if (!a || a.disabled) return '请使用当前可用的操作。';
        if (duo && a.p && player && a.p !== player) return `请 ${a.p}P 来操作。`;
        const before = JSON.stringify(state);
        const result = game.move(id);
        won = !!result.win;
        if (won || before !== JSON.stringify(state)) {
          history.push(before);
          if (history.length > 100) history.shift();
        }
        return result;
      },
      undo() {
        if (!history.length) return '已经回到起点了。';
        Object.assign(state,JSON.parse(history.pop()));
        won = false;
        return '已撤回上一步。';
      }
    };
  }

  // 1. Each instruction is relative to the front of the van. Check every intersection.
  const directions = [[0,-1],[1,0],[0,1],[-1,0]];
  const heading = ['North 北','East 东','South 南','West 西'];
  function mail(level,duo) {
    const [x,y,d,legs] = [
      [0,3,0,[[0,2],[1,2]]],
      [0,1,1,[[0,2],[1,2],[-1,2],[-1,3]]],
      [4,3,3,[[0,1],[1,2],[-1,2],[-1,1],[1,1],[1,2]]]
    ][level-1];
    const route = [[x,y]], lines = [];
    let dir = d;
    for (const [turn,length] of legs) {
      dir = (dir+turn+4)%4;
      const start = turn ? `Turn ${turn<0?'left':'right'} and go` : 'Go straight for';
      lines.push(`${start} ${numbers[length]} block${length===1?'':'s'}.`);
      for (let i=0; i<length; i++) {
        const last = route[route.length-1];
        route.push([last[0]+directions[dir][0],last[1]+directions[dir][1]]);
      }
    }
    const s = {x,y,d,n:0,away:false};
    const voice = () => lines.join(' ')+' Deliver the letter.';
    const done = () => s.n === route.length-1 && !s.away;
    const px = i => 50+80*i, py = i => 32+58*i;
    const van = dot(0,0,19,white)+dot(0,0,17,ink)+path('M0 -27L-10 -15H10Z',coral,white,2)+
      rect(-10,-13,20,25,gold,5)+rect(-7,-10,14,5,teal,2)+rect(-9,-2,18,12,white,2)+line('M-8 0L0 5L8 0',coral);
    const town = waves(240)+rect(19,9,382,226,'#dc9650',35)+rect(19,4,382,225,'#ffe398',35)+rect(24,8,372,216,'#92d77a',31)+
      repeat(4,j => line(`M50 ${py(j)}h320`,cream,22))+repeat(5,i => line(`M${px(i)} 32v174`,cream,22))+
      repeat(4,j => repeat(5,i => dot(px(i),py(j),5,'#d6af7e')))+
      repeat(3,j => repeat(4,i => at(px(i)+40,py(j)+29,
        (i+j)%3===1 ? oval(0,3,28,13,'#56c4be')+at(13,-1,palm,.72) :
          at(-8,0,hut([coral,teal,'#746ac7'][j]),.8)+at(19,1,palm,.6))))+
      at(12,78,boat,.55)+at(409,175,boat,.5);
    return session(duo,s,{
      goal:'按英文路线开邮车，红箭头是车头。转弯只转向，前进一步走一个街区，抵达后交信。',
      roles:['转向','行驶投递'], voice,
      actions:[action('left','Turn left',1),action('right','Turn right',1),action('go','Go 前进',2),action('send','Deliver 交信',2)],
      view() {
        const trail = route.slice(0,s.n+1).map(([a,b]) => `${px(a)} ${py(b)}`).join('L');
        const [a,b] = route[s.n];
        const back = s.away ? dot(px(a),py(b),12,coral)+dot(px(a),py(b),7,gold) : '';
        const art = town+line('M'+trail,teal,8)+repeat(s.n+1,i => dot(px(route[i][0]),py(route[i][1]),3,white))+
          back+at(px(s.x),py(s.y),van,1,s.d*90);
        return scene(voice(),svg(240,`邮车在第 ${s.x+1} 列第 ${s.y+1} 行，朝 ${heading[s.d]}`,art),
          `<b>${heading[s.d]}</b> · ${s.n}/${route.length-1} blocks · ${s.away?'返回橙色圆点':done()?'抵达投递点':'one block = 一个街区'}`);
      },
      move(id) {
        if (id==='send') return done() ? win('Delivered! 每次左转或右转都要看车头的朝向。','The letter is in the mailbox. Well done!') :
          s.away ? '邮车偏离了路线，先回到橙色圆点。' : '还没到达最后一个路口，听听剩下的路线。';
        if (id!=='go') {
          s.d = (s.d+(id==='left'?3:1))%4;
          return `Turn ${id}. 车头现在朝 ${heading[s.d]}。`;
        }
        const nx = s.x+directions[s.d][0], ny = s.y+directions[s.d][1];
        if (nx<0 || nx>4 || ny<0 || ny>3) return '前面是海，先转动车头。';
        s.x=nx; s.y=ny;
        const next = route[s.n+1];
        if (!s.away && next && nx===next[0] && ny===next[1]) s.n++;
        s.away = nx!==route[s.n][0] || ny!==route[s.n][1];
        if (s.away) return 'Off course! 撤回一步，或开回橙色圆点再接着走。';
        return done() ? 'You are here! 到站了，请投递。' : `On track! 已走对 ${s.n} 个街区。`;
      },
      hint() {
        if (done()) return '已按顺序经过所有路口，按 Deliver 交信。';
        const [a,b] = route[s.n+(s.away?0:1)];
        const want = a>s.x?1:a<s.x?3:b>s.y?2:0;
        const turn = ['Go 直走一格','Turn right 右转后直走','Turn around 连转两次再直走','Turn left 左转后直走'][(want-s.d+4)%4];
        return `${s.away?'先回橙色圆点':'下一个街区'}，目标方向是 ${heading[want]}。${turn}。`;
      }
    });
  }

  // 2. Build an edible stack from the bottom up. The lid locks in the preparation.
  const layers = {
    cheese: path('M-76 -6H76L70 5H30L16 12L5 5H-76Z',gold,'#dc922b',2)+dot(-32,0,3,'#e8a02e'),
    tomato: repeat(3,i => rect(-75+50*i,-7,49,14,'#da4931',7)+rect(-70+50*i,-4,35,4,'#ff9472',2)),
    egg: oval(0,0,74,10,'#ecc682')+oval(-2,-2,72,9,white)+oval(8,-5,20,8,'#ffb331'),
    lettuce: path('M-74 -6Q-91 1 -75 7Q-62 1 -51 7T-22 6T7 6T37 6T65 6Q88 14 77 -7Z','#368f4c')+
      line('M-76 -3Q-65 -9 -49 -4T-15 -4T18 -4T52 -4T76 -4','#8cd849',8)
  };
  function cafe(level,duo) {
    const tickets = [
      [["I'd like a cheese and tomato sandwich. Cheese goes on the bottom. Toast it, please.",['cheese','tomato'],'toast']],
      [["I'd like a cold sandwich. Put the egg on the lettuce, then add cheese.",['lettuce','egg','cheese'],'cold']],
      [['Put tomato between the cheese and the egg. Cheese goes on the bottom. Toast it, please.',['cheese','tomato','egg'],'toast'],
       ["I'd like a cold sandwich. Start with lettuce, then add tomato. Put cheese above the tomato and egg on top.",['lettuce','tomato','cheese','egg'],'cold']]
    ][level-1];
    const s = {order:0,stack:[],lid:''};
    const ticket = () => tickets[s.order];
    const voice = () => ticket()[0];
    const mismatch = () => s.stack.findIndex((v,i) => v!==ticket()[1][i]);
    const counter = sky(204)+rect(0,77,420,67,'#4cc9cf')+at(372,89,boat,.8)+at(47,79,palm,1.7)+
      rect(0,129,420,75,'#bc754d')+rect(0,134,420,63,'#f2b877')+repeat(4,i => line(`M${85+i*100} 134l${(i-1.5)*12} 65`,'#e39b5e',2))+
      repeat(12,i => rect(i*35,-11,35,39,i%2?cream:coral,10))+oval(174,165,119,25,'#c58659')+oval(174,160,117,24,'#68b7c9')+
      oval(174,156,117,24,white)+oval(174,155,92,17,'#daeff0')+rect(102,135,144,22,'#c57939',10)+rect(103,135,142,14,'#f8c982',6);
    return session(duo,s,{
      goal:'按订单从下往上加料，选烘烤或冷餐封好三明治，再送餐。做错可撤回或清盘。',
      roles:['配料','制作送餐'], voice,
      actions:[...Object.keys(layers).map(id => action(id,id[0].toUpperCase()+id.slice(1),1)),
        action('toast','Toast 烘烤',2),action('cold','Cold 冷餐',2),action('serve','Serve 送餐',2),action('clear','Clear 清盘',2)],
      view() {
        const top = 135-s.stack.length*15;
        const lid = !s.lid ? '' : at(174,top,path('M-73 -1Q-72 -34 0 -34T73 -1Q73 4 67 4H-65Q-73 4 -73 -1',s.lid==='toast'?'#b96326':'#ecaa51')+
          repeat(7,i => oval(-48+i*16,-15-i%2*8,3,1.6,cream))+line('M-66 0H66','#f7ce80',5)+
          (s.lid==='toast'?repeat(3,i => line(`M${(i-1)*24} -40q-7 -7 0 -12t0 -9`,white,3)):''));
        const art = counter+at(329,92,person(s.order),1.45)+rect(279,115,102,30,ink,9)+text(330,136,`Table ${s.order+1}`,17,white)+
          s.stack.map((food,i) => at(174,128-i*15,layers[food])).join('')+lid+
          (s.lid ? rect(288,152,84,27,cream,10)+text(330,171,s.lid==='toast'?'Toasted':'Cold') : '');
        return scene(voice(),svg(204,'三明治制作台',art),`订单 ${s.order+1}/${tickets.length} · 从底到顶 <b>bread${s.stack.map(f => ' → '+f).join('')}${s.lid?' → bread':''}</b>`);
      },
      move(id) {
        if (id==='clear') { s.stack=[]; s.lid=''; return 'A clean plate. 从底层重新配料。'; }
        if (id==='serve') {
          if (!s.lid) return '先选 Toast 或 Cold，盖上面包。';
          if (s.stack.length!==ticket()[1].length || mismatch()!==-1) return '配料或顺序和订单不符。撤回或清盘，留意 on 和 between。';
          if (s.lid!==ticket()[2]) return '客人要热的还是冷的？撤回封顶，听听订单。';
          if (s.order===tickets.length-1) return win('Order up! on top 表示最上面，on the bottom 表示最下面。','Thank you for the sandwich. It is delicious!');
          s.order++; s.stack=[]; s.lid='';
          return say('下一位客人来了，听听新订单。',voice());
        }
        if (s.lid) return '三明治已封好，可送餐或撤回。';
        if (id==='toast' || id==='cold') {
          if (!s.stack.length) return 'Add a filling first. 先加配料。';
          s.lid=id;
          return id==='toast'?'Toasted! 烤好了。':'Cold sandwich ready! 冷餐做好了。';
        }
        if (s.stack.length>=4) return '配料已叠满四层，可以封顶或撤回。';
        s.stack.push(id);
        return `Added ${id}. 这是第 ${s.stack.length} 层配料。`;
      },
      hint() {
        const [,foods,method] = ticket(), wrong = mismatch();
        if (wrong!==-1) return `从底部数第 ${wrong+1} 层${foods[wrong]?'应放 '+foods[wrong]:'是多余的'}，撤回或清盘重新叠。`;
        if (s.stack.length<foods.length) return `${s.lid?'先撤回封顶。':''}接着放 ${foods[s.stack.length]}，on 表示放在上一层。`;
        if (s.lid!==method) return `${s.lid?'先撤回封顶。':''}客人要${method==='toast'?'烘烤，选 Toast':'冷三明治，选 Cold'}。`;
        return '已经按订单做好，按 Serve 送餐。';
      }
    });
  }

  // 3. Each column is one stride. A jump skips a column, including anything on it.
  function run(level,duo) {
    const [word,example,course] = [
      ['day','Have a nice day!', ['..','BD','..','A~','~X','.Y','..']],
      ['play','We play on the beach.', ['...','BP.','.~.','L.E','...','~OA','..~','RY.','...']],
      ['train','The train is on its way.', ['...','~S.','T.D','~~.','.R.','I~~','~.A','...','H~.','.I~','~M~','N.U','...']]
    ][level-1];
    const rows = course[0].length, finish = course.length-1;
    const s = {x:0,lane:1,count:0};
    const voice = () => `Spell ${word}. ${example}`;
    const keys = ['up','down','step','jump'];
    function tryMove(pos,id) {
      const x = pos.x+(id==='jump'?2:id==='step'?1:0);
      const lane = pos.lane+(id==='up'?-1:id==='down'?1:0);
      if (lane<0 || lane>=rows) return '已经到跑道边缘了。';
      if (x>finish) return '终点就在前面，走一步就够了。';
      const tile = course[x][lane];
      if (tile==='~') return 'Splash! 落点是海水，回到原位。换道或跳过一格。';
      let count = pos.count;
      if (tile!=='.' && x!==0 && !(x===pos.x && word[count-1]===tile.toLowerCase())) {
        if (tile.toLowerCase()!==word[count]) return `Bounce! 字母 ${tile} 不合适，看看单词的下一格。`;
        count++;
      }
      if (x===finish && count!==word.length) return '还有字母没收齐，撤回去找找。';
      return {x,lane,count};
    }
    // Keep a wrong jump from stranding the runner beyond a missed letter or a broken pier.
    function pathToFlag(start) {
      const queue = [[start,[]]], visited = new Set();
      for (let i=0;i<queue.length;i++) {
        const [pos,way] = queue[i];
        if (pos.x===finish) return way;
        const key = `${pos.x},${pos.lane},${pos.count}`;
        if (visited.has(key)) continue;
        visited.add(key);
        for (const id of keys) {
          const next = tryMove(pos,id);
          if (typeof next!=='string') queue.push([next,way.concat(id)]);
        }
      }
      return null;
    }
    const runner = line('M0 13L-7 24H-14M0 13L10 18L14 11',ink,5)+at(0,-3,person(0),.67)+
      line('M-7 6L-15 10M7 7L13 3',coral,5)+rect(1,-19,16,4,coral,2);
    return session(duo,s,{
      goal:'换到相邻跑道，走一格或跳两格。落在字母上按顺序拼词，避开水面，最后踏上旗台。',
      roles:['换道','迈步跳跃'],voice,
      actions:[action('up','Up 上移',1),action('down','Down 下移',1),action('step','Step 走一格',2),action('jump','Jump 跳两格',2)],
      view() {
        const start = Math.max(0,Math.min(s.x-1,finish-6));
        const h = 57+rows*58;
        let art = waves(h)+sky(45)+path('M0 46L60 20L87 38L115 27L162 46Z','#66bd96')+at(392,35,palm,.8);
        for (let col=start;col<=start+6;col++) {
          for (let r=0;r<rows;r++) {
            const tile = course[col][r];
            if (tile==='~') continue;
            const x = 33+(col-start)*59, y = 74+r*58;
            const here = s.x===col && s.lane===r;
            const platform = rect(-26,-18,52,46,'#a45f39',11)+rect(-26,-22,52,44,here?'#fff5aa':'#ffdf98',11)+
              line('M-21 13H21M-21 -14H21','#efba76');
            const flag = line('M-9 14V-17',ink,3)+path('M-8 -17L15 -10L-8 -2Z',coral);
            const badge = tile==='.' || (col===s.x && tile.toLowerCase()===word[s.count-1]) ? '' :
              dot(0,1,18,'#d78920')+dot(0,-2,18,gold)+dot(0,-2,14,cream)+text(0,6,tile,22);
            art += at(x,y,platform+(here?runner:col===finish?flag:badge));
          }
        }
        const spelled = word.slice(0,s.count).toUpperCase()+' _'.repeat(word.length-s.count);
        return scene(`Spell <b style="color:var(--sea)">${word}</b>. ${example}`,svg(h,`第 ${s.lane+1} 条跑道，已前进 ${s.x} 格`,art),
          `<b style="font-size:19px;letter-spacing:3px">${spelled}</b> · ${finish-s.x} steps to the flag`);
      },
      move(id) {
        const next = tryMove(s,id);
        if (typeof next==='string') return next;
        if (!pathToFlag(next)) return '这条路会错过字母或被海水挡住。回到原位，再看看落点。';
        const found = next.count>s.count;
        Object.assign(s,next);
        if (s.x===finish) return win(`${word.toUpperCase()}! ${example}`,`${word.split('').join(', ')}. ${word}. ${example}`);
        if (found) return say(`Got ${word[s.count-1].toUpperCase()}! ${s.count===word.length?'拼好了，去旗台吧。':'继续找下一个字母。'}`,word[s.count-1].toUpperCase()+'.');
        return `${id==='jump'?'Jump!':id==='step'?'Step!':'Switch lanes!'} 当前在第 ${s.lane+1} 条跑道。`;
      },
      hint() {
        const route = pathToFlag(s);
        const move = {up:'向上换道',down:'向下换道',step:'走一格',jump:'跳两格，越过中间那格'};
        return `${s.count<word.length?'下一个字母是 '+word[s.count].toUpperCase():'已拼好单词，向旗台前进'}，先${move[route[0]]}。`;
      }
    });
  }

  // Produce is drawn once for the market shelves and the harvest baskets.
  const food = {
    apple: path('M0 -12C-24 -24 -23 20 -4 17L0 15C22 25 25 -24 0 -12','#ee4d43')+line('M0 -9L3 -20',wood,3)+
      path('M1 -15Q-11 -27 -15 -16Q-9 -12 1 -15',leaf)+oval(-9,-4,3,5,'#ffaf86'),
    carrot: at(0,1,path('M-10 -9Q-11 -13 0 -13T10 -9L2 19Q0 22 -2 19Z','#fa872f')+line('M-6 -4H0M0 4H5','#c95622',2)+
      line('M0 -12L-6 -19M0 -13V-21M0 -13L7 -21','#389c42',4),1,25),
    tomato: oval(0,2,19,16,'#ed4b33')+path('M0 -9L-14 -14L-3 -14L2 -21L4 -14L16 -13L5 -9L9 -4L-1 -8L-8 -5Z','#39874f')+oval(-10,0,4,3,'#ffb385'),
    potato: at(0,1,oval(0,0,19,14,'#bb713f')+oval(0,-2,19,13,'#e8a251')+dot(-11,-3,2,wood)+dot(5,-8,2,wood)+dot(9,4,2,wood),1,-25),
    milk: rect(-13,-12,26,31,white,3)+path('M-13 -11L-6 -20H8L13 -11Z','#3186ba')+rect(-13,1,26,13,'#54b9da')+
      path('M0 -4Q-12 10 0 11Q12 10 0 -4','#1c6aba')+rect(-7,-21,15,4,cream,1),
    bread: rect(-22,-10,44,25,'#ae692c',12)+rect(-22,-13,44,24,'#edaa47',12)+line('M-12 -10L-16 -2M0 -12L-4 -3M12 -11L8 -3',cream,3)
  };
  function shop(level,duo) {
    const [list,budget,stock] = [
      [{apple:1,milk:1},5,[['bread',3],['apple',2],['potato',1],['milk',3],['carrot',2],['tomato',1]]],
      [{apple:2,bread:1,milk:1},9,[['apple',4],['milk',2],['tomato',1],['bread',3],['potato',2],['carrot',1],['apple',2],['milk',4]]],
      [{carrot:2,tomato:2,bread:1},11,[['tomato',4],['carrot',3],['bread',6],['milk',2],['apple',2],['tomato',2],['bread',3],['carrot',2]]]
    ][level-1];
    const s = {item:0,cart:[]};
    const cols = stock.length/2;
    const cost = () => s.cart.reduce((sum,i) => sum+stock[i][1],0);
    const count = key => s.cart.filter(i => stock[i][0]===key).length;
    const itemName = (k,n) => k==='milk'?'carton of milk':k==='bread'?'loaf of bread':k+(n===1?'':k==='tomato'?'es':'s');
    const order = Object.entries(list).map(([k,v]) => `${numbers[v]} ${itemName(k,v)}`);
    const voice = () => `Buy ${order.slice(0,-1).join(', ')} and ${order[order.length-1]}. Spend no more than ${budget} dollars.`;
    const missing = () => Object.keys(list).find(k => count(k)<list[k]);
    const extra = () => s.cart.find(i => count(stock[i][0])>(list[stock[i][0]]||0));
    const cheap = k => stock.reduce((best,[key,price],i) => key===k && (best===-1 || price<stock[best][1]) ? i : best,-1);
    const place = i => `${i<cols?'上层':'下层'}第 ${i%cols+1} 格`;
    return session(duo,s,{
      goal:'左右移动购物车，换层比价。每次拿或退一件光标处的商品，按清单买齐且不超预算再结账。',
      roles:['找货比价','拿退结账'],voice,
      actions:[action('left','Left 左移',1),action('right','Right 右移',1),action('shelf','Switch 换层',1),
        action('take','Take 拿一件',2),action('put','Return 退一件',2),action('pay','Pay 结账',2)],
      view() {
        const width = 400/cols;
        const shelf = rect(0,0,420,244,'#f6cb86')+rect(5,8,410,182,'#ad643e',9)+
          repeat(2,i => rect(9,12+i*90,402,80,'#633c39',8))+
          stock.map(([k,p],i) => {
            const selected = i===s.item, q = s.cart.filter(j => j===i).length;
            return at(10+(i%cols+.5)*width,i<cols?52:142,
              rect(-width/2+2,-39,width-4,78,selected?gold:'#f9deb0',10)+
              rect(-width/2+6,-35,width-12,49,selected?cream:'#efc083',8)+at(0,-11,food[k],.96)+
              text(0,31,`${k} $${p}`,16)+ (selected?path(`M${-width/2+9} -29l13 9l-13 9Z`,teal):'')+
              (q?dot(width/2-18,-22,12,teal)+text(width/2-18,-17,q,15,white):''));
          }).join('');
        const basket = rect(0,192,420,52,ink)+line('M10 198H20L31 226H227',white,4)+
          [45,211].map(x => dot(x,234,5,gold)).join('')+s.cart.map((item,i) => at(43+i*34,211,food[stock[item][0]],.7)).join('')+
          text(324,224,`$${cost()} / $${budget}`,23,cost()>budget?'#ff9c85':white);
        const [name,price] = stock[s.item];
        return scene(voice(),svg(244,`选中 ${name}，价格 ${price} 美元，购物车共 ${cost()} 美元`,shelf+basket),
          `<b>${name} $${price}</b> · 车内 ${s.cart.length?s.cart.map(i=>stock[i][0]).join(' · '):'empty'}`);
      },
      move(id) {
        const [name,price] = stock[s.item];
        if (id==='take') {
          if (s.cart.length>=6) return '购物车满了，选中原价签退货。';
          s.cart.push(s.item);
          return cost()>budget?'Over budget! 超预算了，找找更便宜的价签。':`Added ${name}. 还剩 $${budget-cost()}。`;
        }
        if (id==='put') {
          const index = s.cart.indexOf(s.item);
          if (index<0) return '这格的商品没拿过。货架上的绿色数字表示已拿数量。';
          s.cart.splice(index,1);
          return `Returned ${name}. 退回 $${price}。`;
        }
        if (id==='pay') {
          if (extra()!==undefined) return 'Check your list. 车里有多拿的商品。';
          if (missing()) return 'Something is missing. 数量还没买齐。';
          if (cost()>budget) return 'Too expensive! 同一商品也有不同价格。';
          return win(`Paid $${cost()}. no more than 表示最多花这么多。`,`That will be ${cost()} dollars. Thank you!`);
        }
        if (id==='shelf') s.item=(s.item+cols)%stock.length;
        else s.item=Math.floor(s.item/cols)*cols+(s.item+(id==='left'?cols-1:1))%cols;
        const [k,p] = stock[s.item];
        return say(`${place(s.item)} · ${k} $${p}`,`How much is it? ${numbers[p]} dollar${p>1?'s':''}.`);
      },
      hint() {
        const back = extra() ?? s.cart.find(i => stock[i][1]>stock[cheap(stock[i][0])][1]);
        if (back!==undefined) return `在${place(back)}退一件 ${stock[back][0]}，注意数量和单价。`;
        const key = missing();
        if (!key) return '数量和预算都对了，按 Pay 结账。';
        const i = cheap(key);
        return `还需要 ${list[key]-count(key)} 件 ${key}，${place(i)}每件 $${stock[i][1]}。`;
      }
    });
  }

  // 5. The rescue balloon has a winch. Fly the patient back to the red cross for care.
  function animal(kind,color) {
    const head = oval(0,1,19,16,color)+face(0,0);
    if (kind==='rabbit') return [-9,9].map(x => at(x,-14,oval(0,0,6,16,color)+oval(0,0,3,12,'#ffa9a1'),1,x)).join('')+
      head+rect(-3,6,6,5,white,1)+dot(0,4,2,'#db675e');
    if (kind==='dog') return head+[-17,17].map(x => at(x,-5,oval(0,0,7,15,wood),1,x)).join('')+
      oval(0,7,9,6,cream)+oval(0,4,4,3,ink)+rect(-2,9,4,6,'#ec6e70',2);
    if (kind==='duck') return dot(0,0,17,gold)+path('M-3 -14L-8 -22L1 -19L6 -23V-14Z',gold)+
      face(0,-2)+oval(0,7,11,5,'#f57728')+line('M-8 7H8','#b25826');
    if (kind==='turtle') return oval(-12,8,12,7,'#6abe45')+oval(13,8,12,7,'#6abe45')+
      oval(0,0,19,18,'#19755a')+path('M0 -15L12 -9L9 1H-9L-12 -9Z','#4ca440')+oval(0,8,14,11,'#afdc62')+face(0,7);
    const eyes = color===ink ? dot(-6,0,3,cream)+dot(6,0,3,cream)+dot(-6,0,1.3,ink)+dot(6,0,1.3,ink) : face(0,0);
    return path('M-18 0V-21L-6 -12H6L18 -21V0Z',color)+oval(0,1,19,15,color)+eyes+
      path('M-3 4H3L0 7Z','#ff9085')+line('M-11 5L-23 2M-11 8L-23 10M11 5L23 2M11 8L23 10',color===ink?'#f9d88e':wood,1.5);
  }
  const clinic = rect(-25,-12,50,32,white,4)+path('M-30 -9L0 -28L30 -9Z',coral)+rect(-4,-6,8,23,coral)+rect(-12,2,24,8,coral);
  const compassActions = [action('north','Up 上',1),action('south','Down 下',1),action('west','Left 左',1),action('east','Right 右',1)];
  const compass = ['north','east','south','west'];
  function neighbor(pos,id,cols,rows) {
    const [dx,dy] = directions[compass.indexOf(id)];
    const x = pos%cols+dx, y = Math.floor(pos/cols)+dy;
    return x>=0 && x<cols && y>=0 && y<rows ? y*cols+x : -1;
  }
  function rescue(level,duo) {
    const amber = '#ff943e', brown = '#ae6e44';
    const sites = [null,['rabbit',white],['dog',brown],['cat',amber],['duck',gold],['cat',ink],null,['rabbit',brown],
      ['turtle',leaf],['dog',white],['duck',gold],['cat',ink]];
    const calls = [
      [[3,'water','Find the orange cat. It needs water.']],
      [[7,'wrap','I have long ears and brown fur. My paw hurts.'],[10,'water','I am the yellow duck below the pond. I am thirsty.']],
      [[5,'water','The black cat between a duck and the pond is thirsty.'],[8,'wrap','I have a green shell. I am below a duck. My leg hurts.'],
        [9,'water','I have floppy ears and white fur. I am next to the empty spot where the turtle was. I need a drink.']]
    ][level-1];
    const s = {pos:0,n:0,aboard:false,finished:false};
    const call = () => calls[s.n];
    const voice = () => call()[2];
    const empty = i => calls.some(([index],n) => index===i && (n<s.n || (n===s.n && (s.aboard||s.finished))));
    const px = i => 58+101*(i%4), py = i => 51+78*Math.floor(i/4);
    const balloon = line('M-11 -8L-6 4H6L11 -8',wood,2)+dot(0,-15,15,coral)+oval(0,-15,7,15,gold)+rect(-8,1,16,8,wood,2);
    const island = waves(249)+repeat(12,i => at(px(i),py(i),
      oval(0,8,43,29,'#1ca6b7')+oval(0,5,43,29,'#e9ab55')+oval(0,1,43,29,'#ffe093')+oval(0,-1,38,24,'#89d371')+
      (i===6 ? oval(0,1,31,19,'#38accb')+line('M-18 2h10m5 -8h19m-12 15h11',white,2) :
        at(i%2?28:-27,-12,palm,.52))));
    return session(duo,s,{
      goal:'移动热气球搜寻动物，接上后飞回红十字诊所，按描述给水或包扎。',
      roles:['驾驶气球','接送护理'],voice,
      actions:[...compassActions,action('lift','Lift 接上',2),action('water','Water 给水',2),action('wrap','Wrap 包扎',2)],
      view() {
        const art = island+repeat(12,i => at(px(i),py(i),i===0?clinic:empty(i)?
          line('M-8 0L-2 6L9 -7',teal,5):sites[i]?animal(...sites[i]):''))+
          at(px(s.pos),py(s.pos),line('M-36 -14V-29H-20M20 -29H36V-14M-36 14V29H-20M20 29H36V14',ink,5)+
            at(33,-22,balloon,.85)+(s.aboard?at(25,20,dot(0,0,18,white)+animal(...sites[call()[0]]),.74):''));
        return scene(voice(),svg(249,`气球在第 ${s.pos%4+1} 列，第 ${1+Math.floor(s.pos/4)} 行`,art),
          `Rescue ${s.n+1}/${calls.length} · <b>${s.finished?'Safe!':s.aboard?(s.pos===0?'已回到诊所，请护理':'已接上 '+sites[call()[0]][0]+'，飞回左上角'):'移动取景框，再按 Lift'}</b>`);
      },
      move(id) {
        if (compass.includes(id)) {
          const next = neighbor(s.pos,id,4,3);
          if (next<0) return '已经到海湾边缘了。';
          s.pos=next;
          if (!next) return s.aboard?'At the clinic. 该给水还是包扎？':'这是救援诊所，向小岛出发。';
          return s.aboard?'Back to the clinic! 飞回左上角的诊所。':empty(next)?'这座小岛的动物已经获救。':next===6?'A pond. 这里是池塘。':'Look closely. 核对外形和位置。';
        }
        if (id==='lift') {
          if (s.aboard) return '吊篮里已有动物，先带它回诊所。';
          if (s.pos!==call()[0]) return '再看看颜色、外形或位置，呼救声来自别处。';
          s.aboard=true;
          return say('接到了，带它回到红十字诊所。','Take me to the clinic, please.');
        }
        if (!s.aboard || s.pos!==0) return '先把动物接回左上角的诊所。';
        if (id!==call()[1]) return 'Thirsty 是口渴，hurts 表示疼。再听一遍求救信息。';
        s.aboard=false;
        if (s.n===calls.length-1) {
          s.finished=true;
          return win('All safe! thirsty 需要喝水，受伤了要包扎。','All the animals are safe now.');
        }
        s.n++;
        return say('救援成功！下一只动物正在呼救。',voice());
      },
      hint() {
        if (s.aboard) return s.pos!==0?'把吊篮送回左上角的诊所。':call()[1]==='water'?'需要喝水，按 Water。':'它受伤了，按 Wrap 包扎。';
        const i = call()[0];
        return s.pos===i?'已找到目标，用 Lift 接上。':`寻找 ${sites[i][0]}，从上往下第 ${Math.floor(i/4)+1} 排，左起第 ${i%4+1} 座小岛。`;
      }
    });
  }

  // 6. Check time as well as destination. Everyone on one flight rides the same shuttle.
  function airport(level,duo) {
    const [tickets,calls] = [
      [[['Lily','Lima','8:00'],['Tom','Rome','9:00']],
       [['Rome','9:00',1,'The nine o’clock flight to Rome is boarding at gate two.'],
        ['Lima','8:00',0,'Passengers for Lima, please go to gate one.']]],
      [[['Ava','Paris','8:30'],['Kai','Oslo','9:15'],['Sam','Paris','8:15']],
       [['Paris','8:15',1,'For Paris at a quarter past eight, please go to gate two.'],
        ['Oslo','9:15',2,'The Oslo flight at a quarter past nine is at gate three.'],
        ['Paris','8:30',0,'The flight to Paris at half past eight is at gate one.']]],
      [[['Mia','Tokyo','7:45'],['Ben','Seoul','8:15'],['Ivy','Tokyo','8:15'],['Leo','Tokyo','7:45']],
       [['Tokyo','7:45',2,'Gate change! Both passengers for Tokyo at a quarter to eight, please use gate three instead of gate one.'],
        ['Tokyo','8:15',0,'The Tokyo flight at a quarter past eight is now at gate one, not gate four.'],
        ['Seoul','8:15',3,'Final call for Seoul at eight fifteen. Please go to gate four.']]]
    ][level-1];
    const gates = level+1;
    const s = {n:0,focus:0,seats:[],gate:-1,done:[]};
    const flight = () => calls[s.n];
    const voice = () => flight()[3];
    const matches = i => tickets[i][1]===flight()[0] && tickets[i][2]===flight()[1];
    const gateX = g => g<0?44:88+(g+.5)*324/gates;
    const airplane = path('M0 -32Q6 -30 6 -9L29 6V12L6 4L4 20L13 26V30L0 27L-13 30V26L-4 20L-6 4L-29 12V6L-6 -9Q-6 -30 0 -32Z',white,'#6c939b',1.5)+
      rect(-5,-21,10,5,teal,2)+path('M0 16L9 26H-9Z',coral);
    const terminal = sky(65)+rect(0,50,420,93,'#6995aa')+rect(0,79,420,5,cream)+rect(0,86,420,54,'#49647c')+
      repeat(15,i => rect(7+i*29,112,15,3,white))+rect(0,140,420,100,'#acdcd0')+
      rect(7,48,74,31,ink,6)+text(44,69,'Hall',18,white)+
      repeat(gates,i => at(gateX(i),49,at(0,-21,airplane,.75)+rect(-36,-1,72,31,ink,6)+text(0,20,`Gate ${i+1}`,17,gold)));
    return session(duo,s,{
      goal:'听广播，切换机票并让本班旅客全部上车。左右开到指定登机口，再放行。车回大厅后可调整乘客。',
      roles:['查票上车','接驳放行'],voice,
      actions:[action('next','Next 切票',1),action('board','Board 上下车',1),action('left','Left 左开',2),action('right','Right 右开',2),
        action('drop','Drop off 放行',2),action('hall','Hall 回大厅',2)],
      view() {
        const shuttle = rect(-36,-19,72,33,gold,8)+rect(-30,-15,49,21,white,4)+rect(23,-13,9,16,teal,3)+
          [-22,22].map(x => dot(x,15,7,ink)+dot(x,15,3,white)).join('')+s.seats.map((p,i) => at(-18+i*23,-4,person(p),.4)).join('');
        const w = 412/tickets.length;
        const passes = tickets.map(([name,city,time],i) => {
          const ready = s.done.includes(i), aboard = s.seats.includes(i);
          return at(4+(i+.5)*w,190,rect(3-w/2,-44,w-6,88,i===s.focus&&!ready?gold:ready?'#71c79e':white,10)+
            at(-21,-23,person(i),.51)+text(13,-17,name,17)+text(0,7,city,19)+
            text(0,31,ready?'Safe':aboard?'On bus':time,18,teal));
        }).join('');
        const riders = s.seats.map(i => tickets[i][0]+' '+tickets[i][2]).join(' + ');
        return scene(voice(),svg(239,'机场大厅、接驳车、登机口和机票',terminal+at(gateX(s.gate),111,shuttle)+passes),
          `Flight ${s.n+1}/${calls.length} · <b>${s.gate<0?'Hall':'Gate '+(s.gate+1)}</b> · ${riders||'Empty bus'} · 黄色为当前机票`);
      },
      move(id) {
        if (id==='hall') { s.gate=-1; return 'Back in the hall. 可以重新安排乘客。'; }
        if (id==='next') {
          do { s.focus=(s.focus+1)%tickets.length; } while (s.done.includes(s.focus));
          const [name,city,time] = tickets[s.focus];
          return `${name} · ${city} ${time}`;
        }
        if (id==='board') {
          if (s.gate!==-1) return '乘客只能在 Hall 大厅上下接驳车。';
          const i = s.seats.indexOf(s.focus);
          if (i!==-1) { s.seats.splice(i,1); return '已回候机厅，可以重新选票。'; }
          if (s.seats.length===2) return '接驳车只有两个座位。再按 Board 可以让选中的旅客下车。';
          s.seats.push(s.focus);
          return `${tickets[s.focus][0]} is on the bus. 已上车。`;
        }
        if (id==='drop') {
          if (s.gate<0 || !s.seats.length) return '先让旅客上车，再开到登机口。';
          if (!s.seats.every(matches)) return '车上有其他航班的旅客，回 Hall 核对目的地和时间。';
          if (tickets.some((_,i) => matches(i) && !s.seats.includes(i))) return 'Same flight! 还有同行的旅客，回 Hall 一起接上。';
          if (s.gate!==flight()[2]) return 'Wrong gate. 再听广播，留意改签后的登机口。';
          s.done.push(...s.seats); s.seats=[]; s.gate=-1;
          if (s.done.length===tickets.length) return win('All aboard! past 表示几点过几分，to 表示差几分到几点。','All passengers are on board. Have a nice flight!');
          s.n++; s.focus=tickets.findIndex((_,i) => !s.done.includes(i));
          return say('旅客已登机，接驳车返回大厅。请听下一班广播。',voice());
        }
        if (!s.seats.length) return '请先让乘客上车。';
        const g = s.gate+(id==='left'?-1:1);
        if (g< -1 || g>=gates) return '已到接驳车道尽头。';
        s.gate=g;
        return g<0?'Back in the hall. 回到大厅。':`Gate ${g+1}. 核对登机口后放行。`;
      },
      hint() {
        const alien = s.seats.find(i => !matches(i));
        const missed = tickets.findIndex((_,i) => matches(i) && !s.seats.includes(i));
        if (alien!==undefined || missed!==-1) {
          const i = alien ?? missed;
          const task = s.gate>=0?'先回 Hall':s.focus!==i?`切到 ${tickets[i][0]} 的票`:`按 Board 让 ${tickets[i][0]} ${alien!==undefined?'下车':'上车'}`;
          return `本班去 ${flight()[0]}，时间 ${flight()[1]}。${task}。`;
        }
        return s.gate===flight()[2]?'已到指定登机口，按 Drop off 放行。':`乘客已到齐，往${s.gate<flight()[2]?'右':'左'}开到 Gate ${flight()[2]+1}。`;
      }
    });
  }

  // 7. One wet night grows a crop by one stage. Rain covers all planted beds.
  function farm(level,duo) {
    const growth = {carrot:1,tomato:2,potato:3};
    const beds = level===1?2:3, cans = level===1?2:1;
    const targets = [{carrot:1,tomato:1},{tomato:2,potato:1},{potato:2,carrot:1,tomato:2}][level-1];
    const names = Object.keys(targets);
    const requests = names.map(k => numbers[targets[k]]+' '+k+(targets[k]>1?'es':''));
    const voice = () => `Grow and pick ${requests.slice(0,-1).join(', ')} and ${requests[requests.length-1]}.`;
    const s = {day:1,cursor:0,water:cans,plots:Array(beds).fill(null),picked:{carrot:0,tomato:0,potato:0}};
    const rain = day => level!==1 && day%(level===2?3:4)===2;
    const complete = () => names.every(k => s.picked[k]===targets[k]);
    const ripe = plot => plot && plot.age>=growth[plot.crop];
    const needs = k => (targets[k]||0)-s.picked[k]-s.plots.filter(p => p && p.crop===k).length;
    const wet = plot => plot && (plot.watered || rain(s.day));
    const card = (i,p) => {
      const w = 397/beds, selected = s.cursor===i;
      const soil = rect(4-w/2,-49,w-8,114,selected?gold:'#f5dca1',16)+rect(9-w/2,-44,w-18,79,wet(p)?'#693e32':'#aa663c',12)+
        repeat(3,j => line(`M${17-w/2} ${j*23-27}h${w-34}`,wet(p)?'#875243':'#c8844f',4));
      const plant = !p ? oval(0,5,16,6,'#874c31') : ripe(p) ? dot(0,-7,30,cream)+at(0,-6,food[p.crop],1.25) :
        at(0,6,line('M0 10V-20','#74c246',4)+path('M0 -4Q-25 -3 -26 -23Q-7 -23 0 -4M0 -11Q5 -30 22 -29Q25 -12 0 -11','#92de54'),.65+p.age*.25)+
        at(0,28,repeat(growth[p.crop],j => dot((j-(growth[p.crop]-1)/2)*16,0,5,j<p.age?gold:'#603522')));
      const droplet = path('M0 -12Q-17 10 0 11Q17 10 0 -12','#52d9ff',white,1.5);
      return at(11.5+(i+.5)*w,118,soil+plant+(wet(p)&&!ripe(p)?at(w/2-24,-28,droplet,.82):'')+
        text(0,56,p?p.crop:'empty',17)+text(0,87,!p?'Plant':ripe(p)?'Ready!':`${p.age}/${growth[p.crop]} ${wet(p)?'wet':'dry'}`,16,ink)+
        (selected?path('M-10 -61H10L0 -49Z',ink):''));
    };
    return session(duo,s,{
      goal:'切换田地播种，浇水后过夜长一格。雨天全田自动浇水，成熟按 Pick 收获。可拔掉种错的苗。',
      roles:['选地播种','灌溉收获'],voice,
      actions:[action('next','Next 换田',1),action('carrot','Plant carrot',1),action('tomato','Plant tomato',1),action('potato','Plant potato',1),
        action('water','Water 浇水',2),action('night','Sleep 过夜',2),action('pick','Pick 收获',2),action('pull','Pull 拔苗',2)],
      view() {
        const weather = rain(s.day)?rect(0,0,420,68,'#85b3d2')+repeat(26,i => line(`M${i*17} ${i%4*12}l-5 12`,'#d8ffff',3)):sky(68);
        const field = weather+path('M0 70Q91 22 180 64T420 43V222H0Z','#9bd875')+at(365,42,hut(coral),1.2)+at(401,40,palm,.9)+
          rect(10,11,301,33,ink,13)+text(160,34,`Day ${s.day}  ·  ${rain(s.day)?'Rain':'Sun'}  ·  Water ${s.water}/${cans}`,18,white)+
          s.plots.map((p,i) => card(i,p)).join('');
        const basket = names.map(k => `<b>${k} ${s.picked[k]}/${targets[k]}</b>`).join(' · ');
        return scene(voice(),svg(219,`农田，第 ${s.day} 天，当前第 ${s.cursor+1} 块地`,field),
          `${basket}<br>明天${rain(s.day+1)?'有雨':'晴朗'} · 湿润天数 carrot 1 / tomato 2 / potato 3`);
      },
      move(id) {
        const p = s.plots[s.cursor];
        if (id==='next') { s.cursor=(s.cursor+1)%beds; return `Field ${s.cursor+1}. 已选第 ${s.cursor+1} 块田。`; }
        if (id==='night') {
          if (!s.plots.some(q => q && !ripe(q))) return '先播种，或收获已经成熟的作物。';
          const watered = s.plots.some(q => q && !ripe(q) && wet(q));
          if (!watered && s.water>0) return '土地太干了，先浇水再过夜。';
          for (const q of s.plots) {
            if (!q) continue;
            if (wet(q) && !ripe(q)) q.age++;
            q.watered=false;
          }
          s.day++; s.water=cans;
          return say(`Day ${s.day}. ${rain(s.day)?'下雨了，播种后无需浇水。':'检查成熟的作物和干燥的田地。'}`,rain(s.day)?'It is raining.':'Good morning! Check your crops.');
        }
        if (growth[id]) {
          if (p) return '这块地已种了作物，先换田或拔苗。';
          s.plots[s.cursor]={crop:id,age:0,watered:false};
          return say(`Planted! ${id} 需要 ${growth[id]} 个湿润的夜晚。`,`I planted a ${id}.`);
        }
        if (!p) return '这块田是空的，先选种子。';
        if (id==='pull') {
          s.plots[s.cursor]=null;
          return `Removed ${p.crop}. 拔掉的植株不计入收获，可以重新播种。`;
        }
        if (id==='water') {
          if (ripe(p)) return 'Ready! 已成熟，可以收获了。';
          if (wet(p)) return 'Already wet. 土壤很湿，过夜就能长大。';
          if (!s.water) return '水壶空了，过夜会重新装满。';
          p.watered=true; s.water--;
          return `Watered! 已浇水，今天还剩 ${s.water} 壶。`;
        }
        if (!ripe(p)) return 'Not yet. 湿润的田地过夜才会生长。';
        if (s.picked[p.crop]>=(targets[p.crop]||0)) return '订单不需要更多这种作物，可按 Pull 腾出田地。';
        s.picked[p.crop]++; s.plots[s.cursor]=null;
        if (complete()) return win('Harvest complete! plant 是播种，water 是浇水，pick 是采摘。','We picked all the vegetables!');
        return say(`Picked a ${p.crop}! 继续完成收获清单。`,`I picked a ${p.crop}.`);
      },
      hint() {
        const instruct = (i,what) => `${i===s.cursor?'当前田地':'按 Next 切到第 '+(i+1)+' 块田'}，${what}。`;
        const wrong = s.plots.findIndex(p => p && needs(p.crop)<0);
        if (wrong!==-1) return instruct(wrong,'这里种多了，用 Pull 拔苗');
        const ready = s.plots.findIndex(ripe);
        if (ready!==-1) return instruct(ready,'已经成熟，用 Pick 收获');
        const space = s.plots.indexOf(null), seed = names.find(k => needs(k)>0);
        if (seed && space!==-1) return instruct(space,'种下 '+seed);
        const dry = s.plots.findIndex(p => p && !wet(p));
        if (dry!==-1 && s.water) return instruct(dry,'按 Water 浇水');
        return '按 Sleep 过夜，湿润的田地会生长，明早水壶重新装满。';
      }
    });
  }

  // 8. Two islets share one crossing. Clues refer to landmarks, not to the player's heading.
  const tower = path('M-14 20L-8 -13H8L14 20Z',white)+path('M-11 4H11L12 12H-12ZM-8 -9H8L10 -1H-10Z',coral)+
    rect(-9,-20,18,11,gold,2)+path('M-14 -20L0 -29L14 -20Z',ink)+rect(-5,12,10,8,wood);
  const rock = path('M-22 12L-17 -7L-4 -16L11 -14L22 12Z','#727f86')+path('M-22 12L-16 -7L-4 -16L10 -14L1 1Z','#a4b6b1');
  const flowers = repeat(3,i => at((i-1)*14,i%2?-8:4,line('M0 3V16','#287d4a',3)+
    repeat(5,j => at(0,0,dot(0,-6,5,'#ef4f41'),1,j*72))+dot(0,0,4,gold),.85));
  const volcano = path('M-29 20L-11 -16H11L29 20Z','#925f49')+path('M-17 -4L-10 -17H10L18 -1L8 -7L3 5L-3 -8L-11 4L-9 -8Z',coral)+
    oval(0,-17,11,4,gold)+dot(-3,-25,4,'#cb8c58')+dot(6,-30,3,'#cb8c58');
  const cave = at(0,0,rock,1.26)+path('M-13 15Q-14 -8 0 -8T13 15Z',ink);
  const chest = rect(-24,-15,48,34,wood,6)+rect(-21,-12,42,28,'#d67a38',4)+rect(-24,-2,48,4,gold)+
    rect(-18,-14,5,30,gold)+rect(13,-14,5,30,gold)+rect(-6,-4,12,10,gold,2)+dot(0,1,2,ink);
  function treasure(level,duo) {
    const clues = [
      [[11,'dig','Dig one step to the right of the palm tree on the left island.','key'],
        [16,'open','Take the key to the boat. Open the chest.']],
      [[5,'dig','Dig halfway between the lighthouse and the palm tree on the same island.','rope'],
        [6,'fix','Stand on the rock beside the broken bridge. Use the rope to fix it.'],
        [9,'dig','Cross the bridge. Dig in the cave below the volcano.','key'],
        [14,'open','Open the chest one step to the right of the red flowers.']],
      [[11,'dig','Find the boat. Dig one step north of it for a rope.','rope'],
        [6,'fix','Go to the rock on the west bank. Mend the bridge with your rope.'],
        [8,'dig','Cross the bridge. I have red petals. Dig one step north of me.','key'],
        [18,'dig','From the cave, go two steps south and one step west. Dig for the second key.','key'],
        [14,'open','Use both keys to open the chest halfway between the cave and the palm tree directly south of it.']]
    ][level-1];
    const s = {pos:15,n:0,bridge:false,keys:0,rope:false,dug:[],found:false};
    const clue = () => clues[s.n];
    const voice = () => clue()[2];
    const landmarks = {0:tower,3:palm,4:volcano,6:rock,9:cave,10:palm,13:flowers,14:rock,16:boat,19:palm};
    const land = waves(278)+[4,252].map(x => rect(x,9,164,266,'#c38a50',38)+rect(x,4,164,266,'#ffdd90',38)+
      rect(x+6,10,152,253,'#a8d97a',34)).join('');
    const bridge = () => line('M-50 -13H50M-50 13H50',wood,4)+
      repeat(7,i => s.bridge || i<2 || i>4 ? rect(-47+i*14,-19,11,38,'#ffd494',3):'');
    const explorer = rect(-11,0,22,20,teal,5)+dot(0,-5,14,'#ffbf7f')+face(0,-5)+
      rect(-18,-16,36,6,wood,3)+rect(-12,-27,24,14,gold,6)+rect(-12,-20,24,5,coral,1);
    return session(duo,s,{
      goal:'按英文线索逐格探索。站在目标格挖掘、修桥或开箱。地图上北下南，左西右东。',
      roles:['探索移动','工具解谜'],voice,
      actions:[...compassActions,action('dig','Dig 挖掘',2),...(level===1?[]:[action('fix','Fix 修桥',2)]),action('open','Open 开箱',2)],
      view() {
        let art = land+at(210,103,bridge())+at(210,37,dot(0,0,28,cream)+path('M0 -20L-8 4L0 1L8 4Z',coral)+text(0,18,'N',16));
        for (let i=0;i<20;i++) {
          if (i%5===2 && i!==7) continue;
          const x = 46+i%5*82, y = 37+Math.floor(i/5)*66;
          const icon = s.found && i===s.pos ? chest : (landmarks[i] || '');
          const select = s.pos===i;
          art+=at(x,y,(i===7?'':rect(-36,-30,72,60,select?'#fff092':'#fff4ba66',18))+
            (s.dug.includes(i)?oval(0,15,17,8,wood):'')+at(select?-11:0,0,icon,select?.78:1)+
            (select?at(icon?19:0,3,explorer,.87):''));
        }
        return scene(voice(),svg(278,`寻宝人位于第 ${s.pos%5+1} 列第 ${Math.floor(s.pos/5)+1} 行`,art),
          `<b>Clue ${s.n+1}/${clues.length}</b> · Keys ${s.keys} ${s.rope?'· Rope':''} ${level>1?(s.bridge?'· Bridge open':'· Broken bridge'):''}`);
      },
      move(id) {
        if (compass.includes(id)) {
          const next = neighbor(s.pos,id,5,4);
          if (next<0 || (next%5===2 && next!==7)) return 'Deep water! 过海要走桥。';
          if (next===7 && !s.bridge) return 'Broken bridge! 先根据线索找到绳子并修桥。';
          s.pos=next;
          return `One step ${id}. 第 ${Math.floor(next/5)+1} 行第 ${next%5+1} 列。`;
        }
        const [dest,tool,,item] = clue();
        if (tool!==id) return id==='open'?'还缺钥匙，先按线索行动。':'看动作词，dig 是挖，fix 是修，open 是开。';
        if (dest!==s.pos) return '这里没有发现。按地标重新定位，one step 只走相邻一格。';
        if (id==='open') {
          s.found=true;
          return win('Treasure found! between 表示在两者之间，north 指北方。','You found the treasure!');
        }
        if (id==='fix') { s.rope=false; s.bridge=true; }
        else {
          s.dug.push(dest);
          if (item==='rope') s.rope=true; else s.keys++;
        }
        s.n++;
        return say(`${id==='fix'?'桥修好了':item==='rope'?'找到了绳子':'挖到一把钥匙'}，读下一条线索。`,voice());
      },
      hint() {
        const [dest,tool] = clue();
        const step = {dig:'Dig 挖掘',fix:'Fix 修桥',open:'Open 开箱'}[tool];
        if (s.pos===dest) return `位置正确，现在按 ${step}。`;
        if (dest%5>2 && s.pos%5<2) return '从左岛第二排的岩石往右走，经木桥到达右岛。';
        return `从上往下第 ${Math.floor(dest/5)+1} 排，左起第 ${dest%5+1} 格（包括海面），到那里${step}。`;
      }
    });
  }

  // 9. An order is checked as a multiset: correct parcels stay in the hold.
  function pack(level,duo){
    const orders=[['blue','blue'],['Red','Red','Red'],['Green','Green','blue','blue','blue']];
    const requested=orders[level-1];
    const instruction=['Pack two small blue boxes.','Pack three large red boxes.','Pack two large green boxes and three small blue boxes.'][level-1];
    const shades={red:'#da5339',blue:'#2279c5',green:'#168562'};
    const large=k=>k[0]!==k[0].toLowerCase();
    const label=k=>(large(k)?'large ':'small ')+k.toLowerCase();
    const parcel=k=>at(0,0,rect(-27,-24,54,48,shades[k.toLowerCase()],6)+rect(-4,-24,8,48,'#fffff488')+rect(-27,-8,54,7,'#fffad8')+rect(-21,3,19,16,cream,3)+text(-11,16,k[0].toUpperCase(),14,ink),large(k)?1:.67);
    const s={color:level===2?'blue':'red',large:false,boxes:[],delivered:false};
    const chosen=()=>s.large?s.color[0].toUpperCase()+s.color.slice(1):s.color;
    function check(){const missing=requested.slice(),extra=[];for(const item of s.boxes){const i=missing.indexOf(item);if(i<0)extra.push(item);else missing.splice(i,1)}return {missing,extra}}
    return session(duo,s,{
      roles:['选颜色和大小','装入和发货'],goal:'听订单，选尺寸和颜色，点一次装入一个箱子。B 蓝、R 红、G 绿。装齐后发货，顺序不限。',voice:instruction,
      actions:[action('red','Red 红',1),action('blue','Blue 蓝',1),action('green','Green 绿',1),action('size','切换大小',1),action('put','装入一个',2),action('take','取回最后一个',2),action('send','Send 发货',2)],
      view(){
        let picture=sky(154)+rect(0,148,420,170,'#47b5c3')+at(364,107,palm,1.5)+rect(8,137,404,12,wood,4)+rect(16,73,210,61,cream,9);
        picture+=at(54,103,parcel(chosen()))+text(148,104,label(chosen()),17,ink)+text(310,123,'Pack & ship',16,ink);
        picture+=path('M18 240H402L365 285H59Z',s.delivered?leaf:coral,ink,3)+line('M43 251H379',cream,4)+rect(15,237,390,9,wood,4);
        for(let i=0;i<5;i++)picture+=s.boxes[i]?at(66+i*72,211,parcel(s.boxes[i])):rect(40+i*72,188,52,46,'#e4fff459',6);
        picture+=text(210,268,s.delivered?'Ready to sail!':`${s.boxes.length} / ${requested.length} boxes`,16,white);
        return scene(instruction,svg(300,'海港货轮与当前选择的箱子',picture),s.boxes.map(label).join(' · ')||'先选一个箱子，再装上船。');
      },
      move(id){
        if(shades[id])s.color=id;
        else if(id==='size')s.large=!s.large;
        else if(id==='put'){
          if(s.boxes.length===5)return '货舱满了。取下装错的箱子再试。';
          s.boxes.push(chosen());return say(`已装 ${s.boxes.length} 个。`,`${numbers[s.boxes.length]} ${s.boxes.length===1?'box':'boxes'} in the hold.`);
        }else if(id==='take'){
          if(!s.boxes.length)return '货舱还是空的。';
          s.boxes.pop();return '已取出最后一个箱子。';
        }else{
          const {missing,extra}=check();
          if(extra.length){const correct=requested.slice();s.boxes=s.boxes.filter(k=>{const i=correct.indexOf(k);if(i<0)return false;correct.splice(i,1);return true});return `退回 ${extra.length} 个多余或规格不符的箱子，正确的留在船上。`}
          if(missing.length)return `还差 ${missing.length} 个箱子，再听一遍订单。`;
          s.delivered=true;return win('货轮出发！先说数量，再说大小和颜色，最后是名词。',instruction);
        }
        return say('现在选的是 '+label(chosen())+'。',label(chosen())+' box.');
      },
      hint(){const {missing,extra}=check();if(extra.length)return '点发货，退回不合要求的箱子。';if(!missing.length)return '订单齐了，现在可以发货！';return `还需要 ${missing.filter(k=>k===missing[0]).length} 个 ${label(missing[0])} 箱子。`}
    });
  }

  window.IslandGames = [
    {id:'mail',name:'港口邮差',area:'海港小镇',topic:'cne_p156',intro:'听英文指路，转动车头，沿海港街道送信。',create:mail},
    {id:'cafe',name:'英语小餐厅',area:'海风餐厅',topic:'cne_p120',intro:'听客人点餐，叠好配料，做一份冷热合意的三明治。',create:cafe},
    {id:'run',name:'单词跑酷',area:'拼读栈道',topic:'cne_p198',intro:'换道跳过海水，踩中金色字母，拼出单词冲向终点。',create:run},
    {id:'shop',name:'超市大采购',area:'椰林集市',topic:'cne_p251',intro:'推车逛货架，比一比价签，用有限的钱买齐清单。',create:shop},
    {id:'rescue',name:'动物救援队',area:'彩虹海湾',topic:'cne_p019',intro:'读懂求救信息，驾驶气球把动物带回诊所。',create:rescue},
    {id:'airport',name:'机场调度员',area:'白云机场',topic:'cne_j049',intro:'听登机广播，核对机票，开接驳车送旅客登机。',create:airport},
    {id:'farm',name:'农场经营',area:'阳光农庄',topic:'cne_p232',intro:'读收获订单，安排播种和浇水，趁雨天种满菜园。',create:farm},
    {id:'map',name:'英语寻宝',area:'双子宝岛',topic:'cne_p047',intro:'读海岛线索，沿途挖出钥匙，找到失落的宝箱。',create:treasure},
    {id:'pack',name:'听音装箱',area:'彩色花园',topic:'cne_p026',intro:'听清箱子的大小、颜色和数量，合作装船发货。',create:pack}
  ];
})();
