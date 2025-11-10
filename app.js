// ===== UTIL & STORAGE =====================================================
const DB_KEY = 'sma_db_v1';
const nowISO = () => new Date().toISOString();
const fmtDate = (iso) => new Date(iso).toLocaleDateString('pt-BR');
const uid = (p='id') => p+'_'+Math.random().toString(36).slice(2,9);
const saveDB = (db) => localStorage.setItem(DB_KEY, JSON.stringify(db));
const loadDB = () => JSON.parse(localStorage.getItem(DB_KEY) || 'null');
const clone = (o)=> JSON.parse(JSON.stringify(o));
const toast = (msg)=> alert(msg);

const ROLES = {ADMIN:'admin', SECRETARIA:'secretaria', BIBLI:'biblioteca', PROF:'prof', ALUNO:'aluno'};

const seedDB = () => ({
  meta:{schoolName:'Escola Estadual de Exemplo'},
  users:[
    {id:uid('u'), email:'admin@escola', name:'Admin', role:ROLES.ADMIN, pass:'123'},
    {id:uid('u'), email:'secretaria@escola', name:'Secretaria', role:ROLES.SECRETARIA, pass:'123'},
    {id:uid('u'), email:'bibli@escola', name:'Biblioteca', role:ROLES.BIBLI, pass:'123'},
    {id:uid('u'), email:'prof@escola', name:'Prof. João', role:ROLES.PROF, pass:'123'},
    {id:uid('u'), email:'aluno@escola', name:'Aluno Teste', role:ROLES.ALUNO, pass:'123'}
  ],
  alunos:[
    {id:uid('a'), nome:'Ana Lima', matricula:'2025A001', turma:'1ºA', turno:'Manhã'},
    {id:uid('a'), nome:'Bruno Souza', matricula:'2025A002', turma:'1ºA', turno:'Manhã'}
  ],
  professores:[{id:uid('p'), nome:'João Silva', cpf:'000.000.000-00', area:'Física'}],
  turmas:[{id:uid('t'), nome:'1ºA', ano:2025, turno:'Manhã'}],
  livros:[{id:uid('l'), isbn:'978857522', titulo:'Física Básica', autor:'Halliday', categoria:'Física', exemplares:3}],
  emprestimos:[],
  chamadas:[],
  protocolos:[],
  licencas:[],
  documentos:[],
  log:[]
});

function ensureDB(){
  let db = loadDB();
  if(!db){ db = seedDB(); saveDB(db); }
  return db;
}

const DB = { get: ensureDB, set: saveDB, reset(){ localStorage.removeItem(DB_KEY);} };

// ===== AUTH ===============================================================
let CURRENT_USER = null;
function login(email, pass){
  const db = DB.get();
  const u = db.users.find(x=>x.email===email && x.pass===pass);
  if(!u) return null;
  CURRENT_USER = {id:u.id, email:u.email, name:u.name, role:u.role};
  return CURRENT_USER;
}
function logout(){ CURRENT_USER=null; }

// ===== RENDERING ==========================================================
const el = (sel)=> document.querySelector(sel);
const viewBody = el('#viewBody');
const viewTitle = el('#viewTitle');
const viewActions = el('#viewActions');
const kpisEl = el('#kpis');
const topNav = el('#topNav');

const NAV_ITEMS = [
  {id:'viewDashboard', label:'🏠 Início', roles:'*'},
  {id:'viewAlunos', label:'👨🏻‍🎓 Alunos', roles:[ROLES.ADMIN, ROLES.SECRETARIA]},
  {id:'viewProfessores', label:'👩🏻‍🏫 Professores', roles:[ROLES.ADMIN, ROLES.SECRETARIA]},
  {id:'viewTurmas', label:'🏷️ Turmas', roles:[ROLES.ADMIN, ROLES.SECRETARIA]},
  {id:'viewChamada', label:'📝 Chamada', roles:[ROLES.ADMIN, ROLES.SECRETARIA, ROLES.PROF]},
  {id:'viewBiblioteca', label:'📚 Biblioteca', roles:[ROLES.ADMIN, ROLES.BIBLI, ROLES.SECRETARIA]},
  {id:'viewProtocolos', label:'🗂️ Protocolos', roles:[ROLES.ADMIN, ROLES.SECRETARIA]},
  {id:'viewLicencas', label:'🧾 Licenças', roles:[ROLES.ADMIN, ROLES.SECRETARIA]},
  {id:'viewConfig', label:'⚙️ Config', roles:[ROLES.ADMIN]}
];

function renderNav(){
  topNav.innerHTML='';
  NAV_ITEMS.forEach(item=>{
    if(item.roles==='*' || item.roles.includes(CURRENT_USER.role)){
      const b = document.createElement('button');
      b.className='btn'; b.textContent=item.label; b.dataset.open=item.id;
      topNav.appendChild(b);
    }
  });
}

function renderKPIs(){
  const db = DB.get();
  const kpis = [
    {label:'Alunos', value: db.alunos.length},
    {label:'Professores', value: db.professores.length},
    {label:'Livros', value: db.livros.length},
    {label:'Empréstimos Abertos', value: db.emprestimos.filter(e=>!e.devolvidoEm).length}
  ];
  kpisEl.innerHTML='';
  kpis.forEach(k=>{
    const d = document.createElement('div'); d.className='card kpi';
    d.innerHTML = `<div class="num">${k.value}</div><div class="muted">${k.label}</div>`;
    kpisEl.appendChild(d);
  });
}

function setView(title, actionsHTML, bodyHTML){
  viewTitle.textContent = title;
  viewActions.innerHTML = actionsHTML || '';
  viewBody.innerHTML = bodyHTML || '';
}

// ===== TEMPLATES & VIEWS ==================================================
function tbl(rows){ return `<table class="table">${rows}</table>` }
function row(cells, th=false){ return `<tr>${cells.map(c=> th?`<th>${c}</th>`:`<td>${c}</td>`).join('')}</tr>` }

// ---- Alunos --------------------------------------------------------------
function viewAlunos(){
  const db = DB.get();
  const header = row(['Matrícula','Nome','Turma','Turno','Ações'], true);
  const rows = db.alunos.map(a=> row([a.matricula, a.nome, a.turma, a.turno,
    `<div class='row'><button class='btn' data-editaluno='${a.id}'>Editar</button><button class='btn danger' data-rmaluno='${a.id}'>Excluir</button></div>`
  ]) ).join('');
  setView('Alunos', `<button class='btn primary' id='addAluno'>Novo Aluno</button> <label class='btn'>Importar CSV <input id='alunosCSV' type='file' accept='.csv' class='sr-only'></label> <button class='btn' id='alunosCSVModel'>Modelo CSV</button>`, tbl(header+rows));
  const inp = document.getElementById('alunosCSV'); if(inp){ inp.onchange=(ev)=>importCSV(ev.target.files[0],'alunos'); }
  const mdl = document.getElementById('alunosCSVModel'); if(mdl){ mdl.onclick=()=>downloadCSVTemplate('alunos'); }
}

function formAluno(a){
  const isNew = !a;
  a = a || {nome:'', matricula:'', turma:'', turno:'Manhã'};
  setView(isNew?'Novo Aluno':'Editar Aluno','',`
    <div class='grid grid-2'>
      <label>Matrícula<input class='input' id='f_matricula' value='${a.matricula}'/></label>
      <label>Nome<input class='input' id='f_nome' value='${a.nome}'/></label>
      <label>Turma<input class='input' id='f_turma' value='${a.turma}'/></label>
      <label>Turno<select id='f_turno' class='input'>
        ${['Manhã','Tarde','Noite'].map(t=>`<option ${a.turno===t?'selected':''}>${t}</option>`).join('')}
      </select></label>
    </div>
    <div class='row' style='margin-top:10px'>
      <button class='btn primary' id='saveAluno'>Salvar</button>
      <button class='btn' data-open='viewAlunos'>Cancelar</button>
    </div>
  `);
  document.querySelector('#saveAluno').onclick = ()=>{
    const db = DB.get();
    const rec = {id:a.id||uid('a'), nome:el('#f_nome').value.trim(), matricula:el('#f_matricula').value.trim(), turma:el('#f_turma').value.trim(), turno:el('#f_turno').value};
    if(!rec.nome||!rec.matricula) return toast('Preencha matrícula e nome.');
    if(a.id){
      const i = db.alunos.findIndex(x=>x.id===a.id); db.alunos[i]=rec;
    }else{ db.alunos.push(rec); }
    DB.set(db); viewAlunos(); renderKPIs();
  };
}

// ---- Professores ---------------------------------------------------------
function viewProfessores(){
  const db = DB.get();
  const header = row(['Nome','CPF','Área','Ações'], true);
  const rows = db.professores.map(p=> row([p.nome, p.cpf, p.area,
    `<div class='row'><button class='btn' data-editprof='${p.id}'>Editar</button><button class='btn danger' data-rmprof='${p.id}'>Excluir</button></div>`
  ]) ).join('');
  setView('Professores', `<button class='btn primary' id='addProf'>Novo Professor</button>`, tbl(header+rows));
}
function formProf(p){
  const isNew = !p; p = p || {nome:'', cpf:'', area:''};
  setView(isNew?'Novo Professor':'Editar Professor','',`
    <div class='grid grid-3'>
      <label>Nome<input class='input' id='fp_nome' value='${p.nome}'/></label>
      <label>CPF<input class='input' id='fp_cpf' value='${p.cpf}'/></label>
      <label>Área<input class='input' id='fp_area' value='${p.area}'/></label>
    </div>
    <div class='row' style='margin-top:10px'>
      <button class='btn primary' id='saveProf'>Salvar</button>
      <button class='btn' data-open='viewProfessores'>Cancelar</button>
    </div>
  `);
  el('#saveProf').onclick = ()=>{
    const db = DB.get();
    const rec = {id:p.id||uid('p'), nome:el('#fp_nome').value.trim(), cpf:el('#fp_cpf').value.trim(), area:el('#fp_area').value.trim()};
    if(!rec.nome) return toast('Informe o nome.');
    if(p.id){ const i=db.professores.findIndex(x=>x.id===p.id); db.professores[i]=rec; }
    else db.professores.push(rec);
    DB.set(db); viewProfessores(); renderKPIs();
  };
}

// ---- Turmas --------------------------------------------------------------
function viewTurmas(){
  const db = DB.get();
  const header = row(['Nome','Ano','Turno','Ações'], true);
  const rows = db.turmas.map(t=> row([t.nome, t.ano, t.turno,
    `<div class='row'><button class='btn' data-editturma='${t.id}'>Editar</button><button class='btn danger' data-rmturma='${t.id}'>Excluir</button></div>`
  ]) ).join('');
  setView('Turmas', `<button class='btn primary' id='addTurma'>Nova Turma</button>`, tbl(header+rows));
}
function formTurma(t){
  const isNew = !t; t = t || {nome:'', ano:new Date().getFullYear(), turno:'Manhã'};
  setView(isNew?'Nova Turma':'Editar Turma','',`
    <div class='grid grid-3'>
      <label>Nome<input class='input' id='ft_nome' value='${t.nome}'/></label>
      <label>Ano<input class='input' id='ft_ano' type='number' value='${t.ano}'/></label>
      <label>Turno<select id='ft_turno' class='input'>
        ${['Manhã','Tarde','Noite'].map(x=>`<option ${t.turno===x?'selected':''}>${x}</option>`).join('')}
      </select></label>
    </div>
    <div class='row' style='margin-top:10px'>
      <button class='btn primary' id='saveTurma'>Salvar</button>
      <button class='btn' data-open='viewTurmas'>Cancelar</button>
    </div>
  `);
  el('#saveTurma').onclick = ()=>{
    const db = DB.get();
    const rec = {id:t.id||uid('t'), nome:el('#ft_nome').value.trim(), ano:parseInt(el('#ft_ano').value,10), turno:el('#ft_turno').value};
    if(!rec.nome) return toast('Informe o nome.');
    if(t.id){ const i=db.turmas.findIndex(x=>x.id===t.id); db.turmas[i]=rec; }
    else db.turmas.push(rec);
    DB.set(db); viewTurmas();
  };
}

// ---- Chamada -------------------------------------------------------------
function viewChamada(){
  const db = DB.get();
  const turmasOpts = db.turmas.map(t=>`<option value='${t.id}'>${t.nome} (${t.turno})</option>`).join('');
  setView('Chamada', `<button class='btn' id='btnHistoricoChamada'>Histórico</button>`, `
    <div class='grid grid-3'>
      <label>Turma<select class='input' id='c_turma'>${turmasOpts}</select></label>
      <label>Data<input class='input' id='c_data' type='date' value='${new Date().toISOString().slice(0,10)}'/></label>
      <div class='row' style='align-items:end'><button class='btn primary' id='c_iniciar'>Iniciar</button></div>
    </div>
    <div id='c_body' style='margin-top:10px'></div>
  `);
  el('#c_iniciar').onclick = ()=>{
    const turmaId = el('#c_turma').value; const turma = db.turmas.find(x=>x.id===turmaId);
    const alunos = db.alunos.filter(a=>a.turma===turma.nome);
    const list = alunos.map(a=>`<label class='row'><input type='checkbox' data-presente='${a.id}' checked/> ${a.nome} <span class='muted'>(${a.matricula})</span></label>`).join('');
    el('#c_body').innerHTML = `
      <div class='card'>
        <h3>${turma.nome} — Lista</h3>
        <div class='grid'>${list||'<div class="muted">Sem alunos nessa turma.</div>'}</div>
        <div class='row' style='margin-top:10px'><button class='btn primary' id='c_salvar'>Salvar</button></div>
      </div>`;
    el('#c_salvar').onclick = ()=>{
      const presencas = alunos.map(a=>({alunoId:a.id, presente:!!document.querySelector(`[data-presente='${a.id}']`).checked}));
      const rec = {id:uid('ch'), turmaId, dataISO:new Date(el('#c_data').value).toISOString(), presencas};
      db.chamadas.push(rec); DB.set(db); toast('Chamada salva.');
    };
  };
  el('#btnHistoricoChamada').onclick = ()=>{
    const rows = db.chamadas.slice(-50).reverse().map(ch=>{
      const turma = db.turmas.find(t=>t.id===ch.turmaId); const presentes = ch.presencas.filter(p=>p.presente).length;
      return row([fmtDate(ch.dataISO), turma?turma.nome:'—', `${presentes}/${ch.presencas.length}`, `<button class='btn' data-exportch='${ch.id}'>CSV</button> <button class='btn' data-pdfch='${ch.id}'>PDF</button>`]);
    }).join('');
    setView('Histórico de Chamadas','', tbl(row(['Data','Turma','Presentes','Ações'],true)+rows));
  };
}

function exportChamadaCSV(id){
  const db = DB.get(); const ch = db.chamadas.find(x=>x.id===id); if(!ch) return;
  const turma = db.turmas.find(t=>t.id===ch.turmaId);
  let csv = `Data,Turma,Aluno,Presente\n`;
  ch.presencas.forEach(p=>{
    const a = db.alunos.find(x=>x.id===p.alunoId);
    csv += `${fmtDate(ch.dataISO)},${turma?turma.nome:''},${a?a.nome:''},${p.presente?'Sim':'Não'}\n`;
  });
  const blob = new Blob([csv],{type:'text/csv'});
  const a = document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=`chamada_${turma?turma.nome:''}_${ch.dataISO.slice(0,10)}.csv`; a.click();
}

function exportChamadaPDF(id){
  const db = DB.get(); const ch = db.chamadas.find(x=>x.id===id); if(!ch) return;
  const turma = db.turmas.find(t=>t.id===ch.turmaId);
  const alunos = ch.presencas.map(p=>{ const a=db.alunos.find(x=>x.id===p.alunoId); return {nome:a?a.nome:'', presente:p.presente};});
  const presentes = alunos.filter(x=>x.presente).length;
  const data = fmtDate(ch.dataISO);
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Chamada ${turma?turma.nome:''} - ${data}</title>
    <style>
      @page{size:A4;margin:18mm}
      body{font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#111}
      h1{font-size:18px;margin:0 0 8px 0}
      .muted{color:#555}
      table{width:100%;border-collapse:collapse;margin-top:8px}
      th,td{border:1px solid #ccc;padding:6px 8px;text-align:left}
      th{background:#f3f4f6}
      .right{text-align:right}
    </style></head><body>
    <h1>${db.meta.schoolName||'Escola'} — Chamada</h1>
    <div class="muted">Turma: <b>${turma?turma.nome:'—'}</b> • Data: <b>${data}</b></div>
    <table>
      <thead><tr><th>#</th><th>Aluno</th><th>Presença</th></tr></thead>
      <tbody>
        ${alunos.map((a,i)=>`<tr><td>${i+1}</td><td>${a.nome}</td><td>${a.presente?'✔ Presente':'✗ Ausente'}</td></tr>`).join('')}
      </tbody>
    </table>
    <p class="right muted">Presentes: ${presentes}/${alunos.length}</p>
    <p class="muted">Gerado em ${new Date().toLocaleString('pt-BR')}</p>
    <script>window.print();</script>
    </body></html>`;
  const w = window.open('', '_blank'); w.document.write(html); w.document.close(); w.focus();
}

// ---- Biblioteca ----------------------------------------------------------
function viewBiblioteca(){
  const db = DB.get();
  const header = row(['ISBN','Título','Autor','Cat.','Ex.','Ações'],true);
  const search = `<input class='input' id='lv_search' placeholder='Buscar por ISBN ou título...'>`;
  const rows = ((term)=>{
    const list = db.livros.filter(l=> !term || l.isbn.toLowerCase().includes(term)|| l.titulo.toLowerCase().includes(term));
    return list.map(l=> row([l.isbn,l.titulo,l.autor,l.categoria,l.exemplares,
      `<div class='row'>
        <button class='btn' data-emprest='${l.id}'>Emprestar</button>
        <button class='btn' data-editlivro='${l.id}'>Editar</button>
        <button class='btn danger' data-rmlivro='${l.id}'>Excluir</button>
      </div>`
    ]) ).join('');
  })('');
  const abertos = db.emprestimos.filter(e=>!e.devolvidoEm);
  const atrasados = abertos.filter(e=> new Date(e.devolverAte) < new Date());
  setView('Biblioteca', `<button class='btn primary' id='addLivro'>Novo Livro</button> <label class='btn'>Importar CSV <input id='livrosCSV' type='file' accept='.csv' class='sr-only'></label> <button class='btn' id='livrosCSVModel'>Modelo CSV</button> <span class='badge'>Em aberto: ${abertos.length}</span><span class='badge' style='border-color:var(--warn);color:#fde68a'>Atrasos: ${atrasados.length}</span>`,
    `${search}`+
    tbl(header+rows)+
    `<div class='card' style='margin-top:12px'>
      <h3>Empréstimos em aberto</h3>
      ${tbl(row(['Aluno','Livro','Retirado em','Devolver até','Ações'],true)+
        abertos.map(e=>{ const a = db.alunos.find(x=>x.id===e.alunoId); const l = db.livros.find(x=>x.id===e.livroId); return row([a?a.nome:'', l?l.titulo:'', fmtDate(e.retiradoEm), fmtDate(e.devolverAte), `<button class='btn primary' data-dev='${e.id}'>Devolver</button>`]); }).join('')
      )}
    </div>`
  );
  const s = document.getElementById('lv_search'); if(s){ s.oninput=()=>{ const term = s.value.trim().toLowerCase(); const list = db.livros.filter(l=> !term || l.isbn.toLowerCase().includes(term)|| l.titulo.toLowerCase().includes(term)); const body = list.map(l=> row([l.isbn,l.titulo,l.autor,l.categoria,l.exemplares,`<div class='row'><button class='btn' data-emprest='${l.id}'>Emprestar</button><button class='btn' data-editlivro='${l.id}'>Editar</button><button class='btn danger' data-rmlivro='${l.id}'>Excluir</button></div>`])).join(''); viewBody.querySelector('table').innerHTML = row(['ISBN','Título','Autor','Cat.','Ex.','Ações'],true)+body; }; }
  const inp = document.getElementById('livrosCSV'); if(inp){ inp.onchange=(ev)=>importCSV(ev.target.files[0],'livros'); }
  const mdl = document.getElementById('livrosCSVModel'); if(mdl){ mdl.onclick=()=>downloadCSVTemplate('livros'); }
}

function formLivro(l){
  const isNew = !l; l = l || {isbn:'', titulo:'', autor:'', categoria:'', exemplares:1};
  setView(isNew?'Novo Livro':'Editar Livro','',`
    <div class='grid grid-3'>
      <label>ISBN<input class='input' id='lv_isbn' value='${l.isbn}'/></label>
      <label>Título<input class='input' id='lv_titulo' value='${l.titulo}'/></label>
      <label>Autor<input class='input' id='lv_autor' value='${l.autor}'/></label>
      <label>Categoria<input class='input' id='lv_cat' value='${l.categoria}'/></label>
      <label>Exemplares<input class='input' id='lv_ex' type='number' value='${l.exemplares}'/></label>
    </div>
    <div class='row' style='margin-top:10px'>
      <button class='btn primary' id='saveLivro'>Salvar</button>
      <button class='btn' data-open='viewBiblioteca'>Cancelar</button>
    </div>
  `);
  el('#saveLivro').onclick = ()=>{
    const db = DB.get();
    const rec = {id:l.id||uid('l'), isbn:el('#lv_isbn').value.trim(), titulo:el('#lv_titulo').value.trim(), autor:el('#lv_autor').value.trim(), categoria:el('#lv_cat').value.trim(), exemplares:parseInt(el('#lv_ex').value,10)||1};
    if(!rec.titulo) return toast('Informe o título.');
    if(l.id){ const i=db.livros.findIndex(x=>x.id===l.id); db.livros[i]=rec; }
    else db.livros.push(rec);
    DB.set(db); viewBiblioteca(); renderKPIs();
  };
}

function formEmprestimo(l){
  const db = DB.get();
  const alunosOpts = db.alunos.map(a=>`<option value='${a.id}'>${a.nome} (${a.matricula})</option>`).join('');
  const hoje = new Date(); const devol = new Date(hoje.getTime()+ 7*24*60*60*1000);
  setView('Novo Empréstimo','',`
    <div class='grid grid-3'>
      <label>Livro<input class='input' value='${l.titulo}' disabled/></label>
      <label>Aluno<select class='input' id='em_aluno'>${alunosOpts}</select></label>
      <label>Prazo<select class='input' id='em_prazo'>
        <option value='7' selected>7 dias</option>
        <option value='15'>15 dias</option>
        <option value='30'>30 dias</option>
      </select></label>
      <label>Devolver até<input class='input' id='em_devol' type='date' value='${devol.toISOString().slice(0,10)}'/></label>
    </div>
    <div class='row' style='margin-top:10px'>
      <button class='btn primary' id='saveEmp'>Confirmar</button>
      <button class='btn' data-open='viewBiblioteca'>Cancelar</button>
    </div>
  `);
  const selPrazo = el('#em_prazo'); if(selPrazo){ selPrazo.onchange=()=>{ const d=new Date(); d.setDate(d.getDate()+parseInt(selPrazo.value,10)); el('#em_devol').value=d.toISOString().slice(0,10); }; selPrazo.dispatchEvent(new Event('change')); }
  el('#saveEmp').onclick = ()=>{
    const alunoId = el('#em_aluno').value; const devolverAte = new Date(el('#em_devol').value).toISOString();
    const rec = {id:uid('e'), alunoId, livroId:l.id, retiradoEm:nowISO(), devolverAte, devolvidoEm:null};
    db.emprestimos.push(rec); DB.set(db); toast('Empréstimo registrado.'); viewBiblioteca(); renderKPIs();
  };
}

function devolverEmprestimo(id){
  const db = DB.get(); const e = db.emprestimos.find(x=>x.id===id); if(!e) return;
  e.devolvidoEm = nowISO(); DB.set(db); toast('Devolução registrada.'); viewBiblioteca(); renderKPIs();
}

// ---- Protocolos (Secretaria) --------------------------------------------
function viewProtocolos(){
  const db = DB.get();
  const header = row(['Número','Assunto','Interessado','Status','Data','Ações'],true);
  const rows = db.protocolos.map(p=> row([p.numero,p.assunto,p.interessado,p.status,fmtDate(p.dataISO), `<button class='btn' data-editprot='${p.id}'>Editar</button>`]) ).join('');
  setView('Protocolos', `<button class='btn primary' id='addProt'>Novo Protocolo</button>`, tbl(header+rows));
}
function formProtocolo(p){
  const isNew = !p; p = p || {numero:('PR-'+String(Math.floor(Math.random()*9000+1000))), assunto:'', interessado:'', status:'Aberto', detalhes:''};
  setView(isNew?'Novo Protocolo':'Editar Protocolo','',`
    <div class='grid grid-2'>
      <label>Número<input class='input' id='pr_num' value='${p.numero}'/></label>
      <label>Interessado<input class='input' id='pr_int' value='${p.interessado}'/></label>
      <label>Assunto<input class='input' id='pr_ass' value='${p.assunto}'/></label>
      <label>Status<select id='pr_st' class='input'>${['Aberto','Em análise','Concluído','Arquivado'].map(s=>`<option ${p.status===s?'selected':''}>${s}</option>`)}</select></label>
    </div>
    <label>Detalhes<textarea class='input' id='pr_det' rows='4'>${p.detalhes||''}</textarea></label>
    <div class='row' style='margin-top:10px'>
      <button class='btn primary' id='saveProt'>Salvar</button>
      <button class='btn' data-open='viewProtocolos'>Cancelar</button>
    </div>
  `);
  el('#saveProt').onclick = ()=>{
    const db = DB.get();
    const rec = {id:p.id||uid('pr'), numero:el('#pr_num').value.trim(), interessado:el('#pr_int').value.trim(), assunto:el('#pr_ass').value.trim(), status:el('#pr_st').value, detalhes:el('#pr_det').value.trim(), dataISO: p.dataISO || nowISO()};
    if(p.id){ const i=db.protocolos.findIndex(x=>x.id===p.id); db.protocolos[i]=rec; } else db.protocolos.push(rec);
    DB.set(db); viewProtocolos();
  };
}

// ---- Licenças Docentes ---------------------------------------------------
function viewLicencas(){
  const db = DB.get();
  const header = row(['Professor','Tipo','Início','Fim','Dias','Motivo'], true);
  const rows = db.licencas.map(l=>{
    const p = db.professores.find(x=>x.id===l.profId);
    const dias = Math.max(1, Math.ceil((new Date(l.fim)-new Date(l.inicio))/(1000*60*60*24))+1);
    return row([p?p.nome:'', l.tipo, fmtDate(l.inicio), fmtDate(l.fim), dias, l.motivo||'—']);
  }).join('');
  setView('Licenças de Professores', `<button class='btn primary' id='addLic'>Nova Licença</button>`, tbl(header+rows));
}
function formLicenca(){
  const db = DB.get();
  const profOpts = db.professores.map(p=>`<option value='${p.id}'>${p.nome}</option>`).join('');
  setView('Nova Licença','',`
    <div class='grid grid-3'>
      <label>Professor<select id='lc_prof' class='input'>${profOpts}</select></label>
      <label>Tipo<select id='lc_tipo' class='input'><option>Atestado</option><option>Licença médica</option><option>Férias</option><option>Outros</option></select></label>
      <label>Início<input id='lc_inicio' class='input' type='date'/></label>
      <label>Fim<input id='lc_fim' class='input' type='date'/></label>
      <label>Motivo<input id='lc_motivo' class='input' placeholder='Opcional'/></label>
    </div>
    <div class='row' style='margin-top:10px'>
      <button class='btn primary' id='saveLic'>Salvar</button>
      <button class='btn' data-open='viewLicencas'>Cancelar</button>
    </div>
  `);
  el('#saveLic').onclick = ()=>{
    const rec = {id:uid('lc'), profId:el('#lc_prof').value, tipo:el('#lc_tipo').value, inicio:new Date(el('#lc_inicio').value).toISOString(), fim:new Date(el('#lc_fim').value).toISOString(), motivo:el('#lc_motivo').value.trim()};
    const db = DB.get(); db.licencas.push(rec); DB.set(db); viewLicencas();
  };
}

// ---- Config --------------------------------------------------------------
function viewConfig(){
  const db = DB.get();
  setView('Configurações', '', `
    <div class='grid grid-3'>
      <label>Nome da escola<input class='input' id='cf_nome' value='${db.meta.schoolName}'/></label>
    </div>
    <div class='grid' style='margin-top:10px'>
      <div class='card'>
        <h3>Usuários</h3>
        <div id='cf_users'></div>
        <div class='row' style='margin-top:8px'><button class='btn' id='addUser'>Adicionar Usuário</button></div>
      </div>
      <div class='card'>
        <h3>Build (arquivos separados)</h3>
        <p class='muted'>Gere os arquivos para deploy com HTML+CSS+JS separados.</p>
        <div class='row wrap'>
          <button class='btn' id='btnGenCSS'>Baixar styles.css</button>
          <button class='btn' id='btnGenApp'>Baixar app.js</button>
          <button class='btn' id='btnGenDB'>Baixar db.js (IndexedDB)</button>
          <button class='btn' id='btnGenIndex'>Baixar index.html</button>
        </div>
        <p class='muted'>Modelos de planilha (CSV):</p>
        <div class='row wrap'>
          <button class='btn' id='btnTplAlunos'>Modelo Alunos</button>
          <button class='btn' id='btnTplLivros'>Modelo Livros</button>
        </div>
      </div>
      <div class='card'>
        <h3>Risco & Senhas</h3>
        <p class='muted'>Este sistema é local (navegador). Para produção, use autenticação do seu provedor e, se possível, um backend real.</p>
      </div>
    </div>
    <div class='row' style='margin-top:10px'>
      <button class='btn primary' id='saveCfg'>Salvar Config</button>
      <button class='btn warn' id='resetDB'>Zerar Banco (cuidado)</button>
    </div>
  `);
  const list = db.users.map(u=>`<div class='row between' style='padding:6px 0;border-bottom:1px solid var(--border)'>
    <div>${u.name} — <span class='badge'>${u.email}</span> <span class='badge'>${u.role}</span></div>
    <div class='row'>
      <button class='btn' data-edituser='${u.id}'>Editar</button>
      <button class='btn danger' data-rmuser='${u.id}'>Excluir</button>
    </div>
  </div>`).join('');
  el('#cf_users').innerHTML = list;

  el('#saveCfg').onclick = ()=>{
    db.meta.schoolName = el('#cf_nome').value.trim()||db.meta.schoolName;DB.set(db); el('#schoolName').textContent=db.meta.schoolName; toast('Configurações salvas.');
  };
  el('#resetDB').onclick = ()=>{ if(confirm('Tem certeza que deseja zerar o banco e recriar dados de exemplo?')){ DB.reset(); ensureDB(); initAfterLogin(); toast('Banco reiniciado.'); } };

  // Build buttons
  el('#btnGenCSS').onclick = ()=> downloadFile('styles.css', generateCSS());
  el('#btnGenApp').onclick = ()=> downloadFile('app.js', '// Gere o app.js a partir desta versão separada já baixada.');
  el('#btnGenDB').onclick = ()=> downloadFile('db.js', (typeof generateDBJS==='function'?generateDBJS():`// db.js placeholder`));
  el('#btnGenIndex').onclick = ()=> downloadFile('index.html', generateIndexHTML());
  el('#btnTplAlunos').onclick = ()=> downloadCSVTemplate('alunos');
  el('#btnTplLivros').onclick = ()=> downloadCSVTemplate('livros');
}

// ===== ROUTER & EVENTS ====================================================
document.addEventListener('click', (e)=>{
  const b = e.target.closest('button'); if(!b) return;
  const open = b.dataset.open; if(open){
    ({viewDashboard,viewAlunos,viewProfessores,viewTurmas,viewChamada,viewBiblioteca,viewProtocolos,viewLicencas,viewConfig}[open])?.();
    return;
  }
  if(b.id==='addAluno') return formAluno();
  if(b.dataset.editaluno){ const db=DB.get(); formAluno(db.alunos.find(x=>x.id===b.dataset.editaluno)); return;}
  if(b.dataset.rmaluno){ const db=DB.get(); db.alunos=db.alunos.filter(x=>x.id!==b.dataset.rmaluno); DB.set(db); viewAlunos(); renderKPIs(); return;}

  if(b.id==='addProf') return formProf();
  if(b.dataset.editprof){ const db=DB.get(); formProf(db.professores.find(x=>x.id===b.dataset.editprof)); return;}
  if(b.dataset.rmprof){ const db=DB.get(); db.professores=db.professores.filter(x=>x.id!==b.dataset.rmprof); DB.set(db); viewProfessores(); renderKPIs(); return;}

  if(b.id==='addTurma') return formTurma();
  if(b.dataset.editturma){ const db=DB.get(); formTurma(db.turmas.find(x=>x.id===b.dataset.editturma)); return;}
  if(b.dataset.rmturma){ const db=DB.get(); db.turmas=db.turmas.filter(x=>x.id!==b.dataset.rmturma); DB.set(db); viewTurmas(); return;}

  if(b.id==='addLivro') return formLivro();
  if(b.dataset.editlivro){ const db=DB.get(); formLivro(db.livros.find(x=>x.id===b.dataset.editlivro)); return;}
  if(b.dataset.rmlivro){ const db=DB.get(); db.livros=db.livros.filter(x=>x.id!==b.dataset.rmlivro); DB.set(db); viewBiblioteca(); renderKPIs(); return;}
  if(b.dataset.emprest){ const db=DB.get(); formEmprestimo(db.livros.find(x=>x.id===b.dataset.emprest)); return;}
  if(b.dataset.dev){ devolverEmprestimo(b.dataset.dev); return;}

  if(b.id==='addProt') return formProtocolo();
  if(b.dataset.editprot){ const db=DB.get(); formProtocolo(db.protocolos.find(x=>x.id===b.dataset.editprot)); return;}

  if(b.id==='addLic') return formLicenca();

  if(b.id==='addUser') return formUser();
  if(b.dataset.edituser){ const db=DB.get(); formUser(db.users.find(x=>x.id===b.dataset.edituser)); return;}
  if(b.dataset.rmuser){ const db=DB.get(); db.users=db.users.filter(x=>x.id!==b.dataset.rmuser); DB.set(db); viewConfig(); return;}

  if(b.dataset.exportch){ exportChamadaCSV(b.dataset.exportch); return;}
  if(b.dataset.pdfch){ exportChamadaPDF(b.dataset.pdfch); return;}
});

// Top buttons
el('#btnExport').onclick = ()=>{
  const blob = new Blob([JSON.stringify(DB.get(), null, 2)], {type:'application/json'});
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='sma_backup.json'; a.click();
};
el('#importFile').addEventListener('change', (ev)=>{
  const f = ev.target.files[0]; if(!f) return; const r = new FileReader();
  r.onload = ()=>{ try { const data=JSON.parse(r.result); saveDB(data); initAfterLogin(); toast('Importado com sucesso.'); } catch(e){ toast('Arquivo inválido.'); } };
  r.readAsText(f);
});

// Quick actions (delegated via main click)
// Login events
el('#btnLogin').onclick = ()=>{
  const u = login(el('#loginEmail').value.trim(), el('#loginPass').value);
  if(!u) return toast('Credenciais inválidas.');
  initAfterLogin();
};
el('#btnSeed').onclick = ()=>{ DB.reset(); ensureDB(); toast('Dados de exemplo recriados.'); };

function initAfterLogin(){
  const db = DB.get();
  el('#login').classList.add('hidden');
  el('#app').classList.remove('hidden');
  el('#schoolName').textContent = db.meta.schoolName;
  el('#userRolePill').textContent = CURRENT_USER.name+ ' — '+ CURRENT_USER.role;
  renderNav(); renderKPIs(); viewDashboard();
}

// Dashboard view
function viewDashboard(){
  const db = DB.get();
  const atrasos = db.emprestimos.filter(e=>!e.devolvidoEm && new Date(e.devolverAte) < new Date());
  setView('Início','',`
    <div class='grid grid-3'>
      <div class='card'>
        <h3>Alertas</h3>
        <ul>
          <li>📚 Empréstimos atrasados: <b>${atrasos.length}</b></li>
          <li>👥 Alunos: <b>${db.alunos.length}</b> — Professores: <b>${db.professores.length}</b></li>
          <li>🗂️ Protocolos abertos: <b>${db.protocolos.filter(p=>p.status!=='Concluído' && p.status!=='Arquivado').length}</b></li>
        </ul>
      </div>
      <div class='card'>
        <h3>Próximos passos</h3>
        <p class='muted'>Use os atalhos à esquerda ou o menu superior para começar.</p>
        <div class='row wrap'>
          <button class='btn' data-open='viewBiblioteca'>📚 Biblioteca</button>
          <button class='btn' data-open='viewChamada'>📝 Chamada</button>
          <button class='btn' data-open='viewProtocolos'>🗂️ Protocolos</button>
          <button class='btn' data-open='viewLicencas'>🧾 Licenças</button>
          <button class='btn' data-open='viewConfig'>⚙️ Config</button>
        </div>
      </div>
      <div class='card'>
        <h3>Dicas de uso</h3>
        <ol>
          <li>Troque a senha do <b>admin@escola</b> em ⚙️ Config &gt; Usuários.</li>
          <li>Cadastre turmas, alunos e professores.</li>
          <li>Registre empréstimos na Biblioteca e acompanhe atrasos.</li>
          <li>Faça backup em Exportar e guarde em local seguro.</li>
        </ol>
      </div>
    </div>
  `);
}

// Helpers de build e CSV
function downloadFile(name, content){
  const blob = new Blob([content], {type: name.endsWith('.html')?'text/html':'text/plain'});
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=name; a.click();
}
function downloadCSVTemplate(kind){
  if(kind==='alunos'){
    const csv = 'matricula,nome,turma,turno\n2025A001,Ana Lima,1ºA,Manhã\n';
    downloadFile('modelo_alunos.csv', csv);
  } else if(kind==='livros'){
    const csv = 'isbn,titulo,autor,categoria,exemplares\n978857522,Física Básica,Halliday,Física,3\n';
    downloadFile('modelo_livros.csv', csv);
  }
}
async function importCSV(file, kind){
  const text = await file.text();
  const lines = text.split(/\r?\n/).filter(x=>x.trim());
  if(lines.length<2) return toast('CSV vazio.');
  const headers = lines[0].split(',').map(h=>h.trim().toLowerCase());
  const db = DB.get();
  for(let i=1;i<lines.length;i++){
    const cols = lines[i].split(','); if(!cols.length) continue;
    const obj = Object.fromEntries(headers.map((h,idx)=>[h, (cols[idx]||'').trim()]));
    if(kind==='alunos'){
      db.alunos.push({id:uid('a'), matricula:obj.matricula||'', nome:obj.nome||'', turma:obj.turma||'', turno:obj.turno||'Manhã'});
    } else if(kind==='livros'){
      db.livros.push({id:uid('l'), isbn:obj.isbn||'', titulo:obj.titulo||'', autor:obj.autor||'', categoria:obj.categoria||'', exemplares:parseInt(obj.exemplares||'1',10)});
    }
  }
  DB.set(db); toast('Importação concluída.');
  if(kind==='alunos') viewAlunos(); else viewBiblioteca();
}

// App bootstrap
(function boot(){ ensureDB(); })();

// ===== EVENT DELEGATION for links in tables =====
document.addEventListener('click', (e)=>{
  const b = e.target.closest('button'); if(!b) return;

  // Biblioteca actions from dynamic search table
  if(b.dataset && b.dataset.emprest){
    const db=DB.get(); formEmprestimo(db.livros.find(x=>x.id===b.dataset.emprest)); return;
  }
});
