// A tiny, deterministic, in-browser SQL interpreter for teaching.
// Supports: SELECT [DISTINCT] list FROM table [WHERE expr] [ORDER BY ...] [LIMIT n] [;]
// It never touches a real database. Later modules extend it.

// stage says when the database gave up: 'read' (couldn't read the query),
// 'check' (a table or column name is wrong) or 'run' (a value went wrong while working).
export class SqlError extends Error {
  constructor(message, hint = '', stage = '') {
    super(message);
    this.name = 'SqlError';
    this.hint = hint;
    this.stage = stage;
  }
}

const KEYWORDS = new Set([
  'SELECT', 'DISTINCT', 'FROM', 'WHERE', 'AND', 'OR', 'NOT', 'ORDER', 'BY', 'ASC', 'DESC',
  'LIMIT', 'AS', 'NULL', 'TRUE', 'FALSE', 'IS', 'UNION', 'ALL',
  'CASE', 'WHEN', 'THEN', 'ELSE', 'END',
  'LIKE', 'IN', 'GROUP', 'HAVING', 'JOIN', 'INNER', 'LEFT', 'OUTER', 'ON',
]);

// Module 7: a database object may carry a `dialect` to behave like a real product.
// Without one, the engine is the forgiving "practice database" of Modules 1–6.
export const DIALECTS = {
  oracle: 'Oracle',
  mysql: 'MySQL',
  postgresql: 'PostgreSQL',
  mssql: 'SQL Server',
};

// ---------- tokenizer ----------
export function tokenize(sql, dialect) {
  const tokens = [];
  let i = 0;
  while (i < sql.length) {
    const ch = sql[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (ch === '#' && dialect && dialect !== 'mysql') {
      throw new SqlError(`${DIALECTS[dialect]} doesn't understand the character "#".`, 'Only MySQL treats # as the start of a comment.');
    }
    // MySQL only treats -- as a comment when a space (or the end of the line) follows it.
    const dashComment = ch === '-' && sql[i + 1] === '-' && (dialect !== 'mysql' || i + 2 >= sql.length || /\s/.test(sql[i + 2]));
    if (dashComment || ch === '#') { // comment to end of line (# is MySQL's)
      while (i < sql.length && sql[i] !== '\n') i++;
      continue;
    }
    if (ch === '@' && sql[i + 1] === '@') { // @@name: a built-in setting (MySQL, SQL Server)
      const m = /^@@[A-Za-z_]+/.exec(sql.slice(i));
      if (!m) throw new SqlError('Expected a name after @@, like @@version.');
      tokens.push({ type: 'var', value: m[0].toLowerCase(), raw: m[0], pos: i });
      i += m[0].length; continue;
    }
    if (dialect === 'mssql' && sql.slice(i, i + 2) === '||') {
      throw new SqlError('SQL Server doesn\'t understand ||.', 'SQL Server joins text with + or CONCAT(…).');
    }
    if (ch === '/' && sql[i + 1] === '*') { // block comment
      const end = sql.indexOf('*/', i + 2);
      if (end === -1) throw new SqlError('A /* comment was opened but never closed with */.');
      i = end + 2;
      continue;
    }
    if (ch === "'") {
      let j = i + 1; let value = '';
      for (;;) {
        if (j >= sql.length) throw new SqlError('A piece of text was opened with a quote mark but never closed.', "Text values need a quote at both ends, like 'Gifts'.");
        if (sql[j] === "'") {
          if (sql[j + 1] === "'") { value += "'"; j += 2; continue; }
          break;
        }
        value += sql[j]; j++;
      }
      tokens.push({ type: 'string', value, pos: i });
      i = j + 1; continue;
    }
    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(sql[i + 1] || ''))) {
      const m = /^[0-9]*\.?[0-9]+/.exec(sql.slice(i));
      tokens.push({ type: 'number', value: Number(m[0]), pos: i });
      i += m[0].length; continue;
    }
    if (/[A-Za-z_]/.test(ch)) {
      // Names may contain $ (v$version) and a dot (information_schema.tables).
      const m = /^[A-Za-z_][A-Za-z0-9_$]*(?:\.[A-Za-z_][A-Za-z0-9_$]*)?/.exec(sql.slice(i));
      const upper = m[0].toUpperCase();
      tokens.push(KEYWORDS.has(upper) ? { type: 'kw', value: upper, raw: m[0], pos: i } : { type: 'ident', value: m[0], pos: i });
      i += m[0].length; continue;
    }
    const two = sql.slice(i, i + 2);
    if (['<=', '>=', '<>', '!=', '||'].includes(two)) { tokens.push({ type: 'op', value: two, pos: i }); i += 2; continue; }
    if ('=<>*,();+-/'.includes(ch)) { tokens.push({ type: 'op', value: ch, pos: i }); i++; continue; }
    if (ch === '"') throw new SqlError('Double quotes ( " ) are not used for text here.', "Wrap text in single quotes instead: 'Gifts'.");
    throw new SqlError(`The character "${ch}" is not something this practice database understands.`);
  }
  return tokens;
}

// ---------- parser ----------
class Parser {
  constructor(tokens, dialect) { this.t = tokens; this.i = 0; this.dialect = dialect; }
  isIdent(v) { const t = this.peek(); return t && t.type === 'ident' && t.value.toUpperCase() === v; }
  peek(o = 0) { return this.t[this.i + o]; }
  next() { return this.t[this.i++]; }
  isKw(v) { const t = this.peek(); return t && t.type === 'kw' && t.value === v; }
  isOp(v) { const t = this.peek(); return t && t.type === 'op' && t.value === v; }
  acceptKw(v) { if (this.isKw(v)) { this.i++; return true; } return false; }
  acceptOp(v) { if (this.isOp(v)) { this.i++; return true; } return false; }
  expectKw(v, hint) {
    if (!this.acceptKw(v)) {
      const t = this.peek();
      throw new SqlError(`Expected the word ${v} ${t ? `but found "${t.raw || t.value}"` : 'but the query ended'}.`, hint);
    }
  }

  // query := statement [;] and nothing after it
  parseQuery() {
    if (!this.t.length) throw new SqlError('The query is empty.', 'Try: SELECT * FROM products');
    const query = this.parseStatement();
    this.acceptOp(';');
    if (this.peek()) {
      const t = this.peek();
      throw new SqlError(`Didn't expect "${t.raw || t.value}" here.`, 'Check the order of the parts: SELECT … FROM … WHERE … ORDER BY … LIMIT …');
    }
    return query;
  }

  // statement := core (UNION [ALL] core)* [ORDER BY …] [LIMIT n]
  parseStatement() {
    const parts = [this.parseCore()];
    const all = [];
    while (this.acceptKw('UNION')) {
      all.push(this.acceptKw('ALL'));
      if (!this.isKw('SELECT')) throw new SqlError('UNION must be followed by another SELECT.', 'Write a second SELECT after UNION: … UNION SELECT …');
      parts.push(this.parseCore());
    }
    const query = { parts, all, orderBy: [], limit: null };
    // Single-SELECT queries keep the old flat shape too, for callers that read it.
    Object.assign(query, { distinct: parts[0].distinct, columns: parts[0].columns, table: parts[0].table, where: parts[0].where });
    if (this.acceptKw('ORDER')) {
      this.expectKw('BY');
      do {
        const expr = this.parseAdditive();
        let dir = 'ASC';
        if (this.acceptKw('DESC')) dir = 'DESC'; else this.acceptKw('ASC');
        query.orderBy.push({ expr, dir });
      } while (this.acceptOp(','));
    }
    const d = this.dialect;
    if (this.acceptKw('LIMIT')) {
      if (d === 'oracle') throw new SqlError('Oracle has no LIMIT.', 'A real Oracle database says: ORA-00933: SQL command not properly ended. Oracle writes FETCH FIRST 3 ROWS ONLY instead.');
      if (d === 'mssql') throw new SqlError('SQL Server has no LIMIT.', 'SQL Server reports a syntax error here. It writes SELECT TOP 3 … instead.');
      const n = this.next();
      if (!n || n.type !== 'number') throw new SqlError('LIMIT needs a number after it, like LIMIT 3.');
      query.limit = n.value;
    } else if (this.isIdent('FETCH') && (!d || d === 'oracle' || d === 'postgresql')) {
      this.i++; // FETCH FIRST n ROWS ONLY
      if (!this.isIdent('FIRST')) throw new SqlError('Expected FIRST after FETCH, as in FETCH FIRST 3 ROWS ONLY.');
      this.i++;
      const n = this.next();
      if (!n || n.type !== 'number') throw new SqlError('Expected a number, as in FETCH FIRST 3 ROWS ONLY.');
      if (!this.isIdent('ROWS') && !this.isIdent('ROW')) throw new SqlError('Expected ROWS ONLY, as in FETCH FIRST 3 ROWS ONLY.');
      this.i++;
      if (!this.isIdent('ONLY')) throw new SqlError('Expected ONLY, as in FETCH FIRST 3 ROWS ONLY.');
      this.i++;
      query.limit = n.value;
    }
    if (parts.length === 1 && parts[0].top != null && query.limit == null) query.limit = parts[0].top;
    return query;
  }

  // core := SELECT [DISTINCT] [TOP n] list [FROM table] [WHERE condition]
  parseCore() {
    this.expectKw('SELECT', 'Every question starts with SELECT.');
    const distinct = this.acceptKw('DISTINCT');
    let top = null;
    if (this.dialect === 'mssql' && this.isIdent('TOP') && this.peek(1)?.type === 'number') { this.i++; top = this.next().value; }
    const columns = this.parseSelectList();
    let table = null; let alias = null; const joins = [];
    if (this.acceptKw('FROM')) {
      table = this.tableName();
      alias = this.maybeAlias();
      // [INNER | LEFT [OUTER]] JOIN table [alias] ON condition
      while (this.isKw('JOIN') || this.isKw('INNER') || this.isKw('LEFT')) {
        let type = 'inner';
        if (this.acceptKw('LEFT')) { type = 'left'; this.acceptKw('OUTER'); } else this.acceptKw('INNER');
        this.expectKw('JOIN', 'Write INNER JOIN or LEFT JOIN, followed by a table name.');
        const t = this.tableName();
        const a = this.maybeAlias();
        this.expectKw('ON', 'A JOIN needs ON and a condition that links the two tables, like ON orders.product_id = products.id.');
        joins.push({ type, table: t, alias: a, on: this.parseOr() });
      }
    } else if (this.dialect === 'oracle') {
      throw new SqlError('In Oracle, every SELECT needs a FROM.', 'A real Oracle database says: ORA-00923: FROM keyword not found where expected. For a fixed value, use the one-row table dual: SELECT \'abc\' FROM dual');
    }
    const where = this.acceptKw('WHERE') ? this.parseOr() : null;
    const groupBy = [];
    if (this.acceptKw('GROUP')) {
      this.expectKw('BY', 'Write GROUP BY followed by a column.');
      do { groupBy.push(this.parseAdditive()); } while (this.acceptOp(','));
    }
    const having = this.acceptKw('HAVING') ? this.parseOr() : null;
    return { distinct, columns, table, alias, joins, where, groupBy, having, top };
  }

  tableName() {
    const tableTok = this.next();
    if (!tableTok || tableTok.type !== 'ident') throw new SqlError('Expected a table name after FROM.', 'Put the name of a table after FROM, for example FROM products.');
    return tableTok.value;
  }

  // An optional short name for a table: FROM products p, or FROM products AS p.
  maybeAlias() {
    const hadAs = this.acceptKw('AS');
    const t = this.peek();
    if (t && t.type === 'ident' && !['FETCH', 'TOP'].includes(t.value.toUpperCase())) { this.i++; return t.value; }
    if (hadAs) throw new SqlError('Expected a short name after AS.');
    return null;
  }

  parseSelectList() {
    const list = [];
    do {
      if (this.acceptOp('*')) { list.push({ star: true }); continue; }
      const expr = this.parseAdditive();
      let alias = null;
      if (this.acceptKw('AS')) {
        const a = this.next();
        if (!a || a.type !== 'ident') throw new SqlError('Expected a name after AS.');
        alias = a.value;
      } else if (this.peek() && this.peek().type === 'ident') {
        alias = this.next().value; // "SELECT name price" → price is a label for name, as in real SQL
      }
      list.push({ expr, alias });
    } while (this.acceptOp(','));
    return list;
  }

  parseOr() {
    let left = this.parseAnd();
    while (this.acceptKw('OR')) left = { type: 'or', left, right: this.parseAnd() };
    return left;
  }
  parseAnd() {
    let left = this.parseNot();
    while (this.acceptKw('AND')) left = { type: 'and', left, right: this.parseNot() };
    return left;
  }
  parseNot() {
    if (this.acceptKw('NOT')) return { type: 'not', expr: this.parseNot() };
    return this.parseComparison();
  }
  parseComparison() {
    const left = this.parseAdditive();
    if (this.acceptKw('IS')) {
      const neg = this.acceptKw('NOT');
      this.expectKw('NULL');
      return { type: 'isnull', expr: left, neg };
    }
    let neg = false;
    if (this.isKw('NOT') && this.peek(1)?.type === 'kw' && ['LIKE', 'IN'].includes(this.peek(1).value)) { this.i++; neg = true; }
    if (this.acceptKw('LIKE')) return { type: 'like', expr: left, pattern: this.parseAdditive(), neg };
    if (this.acceptKw('IN')) {
      if (!this.acceptOp('(')) throw new SqlError('IN needs a list in brackets, like IN (\'Gifts\', \'Home\').');
      if (this.isKw('SELECT')) {
        const query = this.parseStatement();
        if (!this.acceptOp(')')) throw new SqlError('The bracket after IN was never closed.');
        return { type: 'in', expr: left, sub: query, neg };
      }
      const list = [];
      do { list.push(this.parseAdditive()); } while (this.acceptOp(','));
      if (!this.acceptOp(')')) throw new SqlError('The list after IN was opened with a bracket but never closed.', 'Write it like IN (\'Gifts\', \'Home\').');
      return { type: 'in', expr: left, list, neg };
    }
    if (neg) throw new SqlError('Expected LIKE or IN after NOT.');
    const t = this.peek();
    if (t && t.type === 'op' && ['=', '!=', '<>', '<', '>', '<=', '>='].includes(t.value)) {
      this.i++;
      return { type: 'cmp', op: t.value, left, right: this.parseAdditive() };
    }
    return left;
  }
  // additive := multiplicative (('+' | '-' | '||') multiplicative)*
  parseAdditive() {
    let left = this.parseMultiplicative();
    for (;;) {
      const t = this.peek();
      if (t && t.type === 'op' && ['+', '-', '||'].includes(t.value)) {
        this.i++;
        left = { type: 'bin', op: t.value, left, right: this.parseMultiplicative() };
      } else return left;
    }
  }
  parseMultiplicative() {
    let left = this.parseUnary();
    for (;;) {
      const t = this.peek();
      if (t && t.type === 'op' && ['*', '/'].includes(t.value)) {
        this.i++;
        left = { type: 'bin', op: t.value, left, right: this.parseUnary() };
      } else return left;
    }
  }
  parseUnary() {
    if (this.acceptOp('-')) {
      const e = this.parseUnary();
      return e.type === 'lit' && typeof e.value === 'number' ? { type: 'lit', value: -e.value } : { type: 'neg', expr: e };
    }
    return this.parsePrimary();
  }
  parsePrimary() {
    const t = this.next();
    if (!t) throw new SqlError('The query ended too early.', 'Something is missing at the end.');
    if (t.type === 'number') return { type: 'lit', value: t.value };
    if (t.type === 'string') return { type: 'lit', value: t.value };
    if (t.type === 'var') return { type: 'var', name: t.value };
    if (t.type === 'kw' && t.value === 'CASE') return this.parseCase();
    if (t.type === 'ident' && t.value.toUpperCase() === 'CAST' && this.isOp('(')) return this.parseCast();
    if (t.type === 'op' && t.value === '(' && this.isKw('SELECT')) { // subquery used as a value
      const query = this.parseStatement();
      if (!this.acceptOp(')')) throw new SqlError('The bracket around the inner SELECT was never closed.', 'A query inside a query sits in brackets: ( SELECT … ).');
      return { type: 'sub', query };
    }
    if (t.type === 'ident' && this.isOp('(')) { // function call
      this.i++;
      const args = [];
      const distinct = this.acceptKw('DISTINCT'); // COUNT(DISTINCT x)
      if (t.value.toUpperCase() === 'COUNT' && this.acceptOp('*')) args.push({ type: 'star' }); // COUNT(*)
      else if (!this.isOp(')')) {
        do { args.push(this.parseAdditive()); } while (this.acceptOp(','));
      }
      if (!this.acceptOp(')')) throw new SqlError(`The brackets after ${t.value.toUpperCase()} were opened but never closed.`, `Write it like ${t.value.toUpperCase()}(…).`);
      return { type: 'fn', name: t.value.toUpperCase(), args, distinct };
    }
    if (t.type === 'ident') return { type: 'col', name: t.value };
    if (t.type === 'kw' && t.value === 'NULL') return { type: 'lit', value: null };
    if (t.type === 'kw' && (t.value === 'TRUE' || t.value === 'FALSE')) return { type: 'lit', value: t.value === 'TRUE' };
    if (t.type === 'op' && t.value === '(') {
      const e = this.parseOr();
      if (!this.acceptOp(')')) throw new SqlError('A bracket was opened but never closed.');
      return e;
    }
    throw new SqlError(`Didn't expect "${t.raw || t.value}" here.`);
  }

  // CASE WHEN cond THEN v … [ELSE v] END, or the short form CASE x WHEN value THEN v … END
  parseCase() {
    const operand = this.isKw('WHEN') ? null : this.parseAdditive();
    const whens = [];
    while (this.acceptKw('WHEN')) {
      const test = this.parseOr();
      const cond = operand ? { type: 'cmp', op: '=', left: operand, right: test } : test;
      this.expectKw('THEN', 'Each WHEN needs a THEN: WHEN condition THEN value.');
      whens.push({ cond, then: this.parseOr() });
    }
    if (!whens.length) throw new SqlError('A CASE needs at least one WHEN … THEN … line.', 'For example: CASE WHEN price < 10 THEN \'cheap\' ELSE \'dear\' END');
    const otherwise = this.acceptKw('ELSE') ? this.parseOr() : null;
    this.expectKw('END', 'Every CASE finishes with the word END.');
    return { type: 'case', whens, otherwise };
  }

  // CAST(value AS type), where type may carry a size like VARCHAR(20)
  parseCast() {
    this.i++; // (
    const expr = this.parseOr();
    this.expectKw('AS', 'Write it like CAST(value AS INT).');
    const tt = this.next();
    if (!tt || tt.type !== 'ident') throw new SqlError('Expected a kind of value after AS, like INT or TEXT.');
    let size = null;
    if (this.acceptOp('(')) {
      const n = this.next();
      if (!n || n.type !== 'number') throw new SqlError('Expected a number inside the brackets, like VARCHAR(20).');
      size = n.value;
      if (this.acceptOp(',')) this.next();
      if (!this.acceptOp(')')) throw new SqlError('A bracket was opened but never closed.');
    }
    if (!this.acceptOp(')')) throw new SqlError('The brackets after CAST were opened but never closed.', 'Write it like CAST(value AS INT).');
    const to = tt.value.toUpperCase();
    if (!CAST_KINDS[to]) throw new SqlError(`This practice database can't CAST to ${to}.`, 'Kinds it knows: INT, INTEGER, NUMERIC, DECIMAL, TEXT, VARCHAR, CHAR.');
    return { type: 'cast', expr, to, size };
  }
}

const CAST_KINDS = {
  INT: 'int', INTEGER: 'int', BIGINT: 'int', SMALLINT: 'int', SIGNED: 'int',
  NUMERIC: 'num', DECIMAL: 'num', REAL: 'num', FLOAT: 'num',
  TEXT: 'text', VARCHAR: 'text', CHAR: 'text', VARCHAR2: 'text', NVARCHAR: 'text',
};

function castValue(v, to, size) {
  if (v == null) return null;
  const kind = CAST_KINDS[to];
  if (kind === 'text') { const s = asText(v); return size ? s.slice(0, size) : s; }
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (kind === 'int') {
    if (typeof v === 'number') return Math.sign(v) * Math.round(Math.abs(v));
    const s = String(v).trim();
    if (/^[+-]?\d+$/.test(s)) return Number(s);
    throw new SqlError(`Can't turn "${v}" into a whole number (${to}).`, `A real PostgreSQL database words it like this: invalid input syntax for type integer: "${v}"`, 'run');
  }
  if (typeof v === 'number') return v;
  const s = String(v).trim();
  if (/^[+-]?(\d+\.?\d*|\.\d+)$/.test(s)) return Number(s);
  throw new SqlError(`Can't turn "${v}" into a number (${to}).`, `A real PostgreSQL database words it like this: invalid input syntax for type numeric: "${v}"`, 'run');
}

export function parse(sql, dialect) {
  try {
    return new Parser(tokenize(sql, dialect), dialect).parseQuery();
  } catch (err) {
    if (err instanceof SqlError && !err.stage) err.stage = 'read';
    throw err;
  }
}

// ---------- evaluator ----------
function findTable(db, name) {
  const key = Object.keys(db.tables).find((k) => k.toLowerCase() === name.toLowerCase());
  if (!key) {
    const real = {
      oracle: 'A real Oracle database says: ORA-00942: table or view does not exist',
      postgresql: `A real PostgreSQL database says: relation "${name}" does not exist`,
      mysql: `A real MySQL database says: Table '${name.includes('.') ? name : `shop.${name}`}' doesn't exist`,
      mssql: `A real SQL Server database says: Invalid object name '${name}'.`,
    }[db.dialect];
    throw new SqlError(`There is no table called "${name}".`, real || `Tables you can use: ${Object.keys(db.tables).join(', ')}.`, 'check');
  }
  return { key, table: db.tables[key] };
}

function resolveCol(table, tableName, rawName) {
  if (table.isJoin) { // columns are stored as table.column
    const lower = rawName.toLowerCase();
    const hits = lower.includes('.') ? table.columns.filter((c) => c.name.toLowerCase() === lower) : table.columns.filter((c) => c.short.toLowerCase() === lower);
    if (hits.length === 1) return hits[0].name;
    if (hits.length > 1) {
      throw new SqlError(`"${rawName}" is ambiguous: ${hits.map((h) => h.name).join(' and ')} both have that name.`, `Say which table you mean, for example ${hits[0].name}.`, 'check');
    }
    throw new SqlError(`None of the joined tables has a column called "${rawName}".`, `Columns you can use: ${table.columns.map((c) => c.name).join(', ')}.`, 'check');
  }
  let name = rawName;
  if (rawName.includes('.') && tableName && !tableName.includes('.')) { // products.name, or p.name with an alias
    const [pre, col] = rawName.split('.');
    if (![tableName, table.alias].filter(Boolean).some((x) => x.toLowerCase() === pre.toLowerCase())) {
      throw new SqlError(`"${pre}" isn't the name of a table in this query.`, `Write ${table.alias || tableName}.${col}, or just ${col}.`, 'check');
    }
    name = col;
  }
  const col = table.columns.find((c) => c.name.toLowerCase() === name.toLowerCase());
  if (!col && tableName === null) {
    throw new SqlError(`This SELECT has no FROM, so "${name}" can't be a column.`, `Add FROM and a table, or use a fixed value such as 123 or '${name}'.`, 'check');
  }
  if (!col) {
    throw new SqlError(`The table "${tableName}" has no column called "${name}".`, `Its columns are: ${table.columns.map((c) => c.name).join(', ')}.`, 'check');
  }
  return col.name;
}

function evalExpr(e, row, ctx) {
  switch (e.type) {
    case 'lit': return e.value;
    case 'col': return row[resolveCol(ctx.table, ctx.name, e.name)];
    case 'and': {
      const l = evalExpr(e.left, row, ctx); const r = evalExpr(e.right, row, ctx);
      if (l === false || r === false) return false;
      if (l == null || r == null) return null;
      return true;
    }
    case 'or': {
      const l = evalExpr(e.left, row, ctx); const r = evalExpr(e.right, row, ctx);
      if (l === true || r === true) return true;
      if (l == null || r == null) return null;
      return false;
    }
    case 'bin': {
      const d = ctx.db?.dialect;
      let l = evalExpr(e.left, row, ctx); let r = evalExpr(e.right, row, ctx);
      if (e.op === '||' && d === 'mysql') { // in MySQL, || means OR
        const tl = l == null ? null : looseNumber(l) !== 0; const tr = r == null ? null : looseNumber(r) !== 0;
        if (tl === true || tr === true) return 1;
        return tl == null || tr == null ? null : 0;
      }
      if (e.op === '||' && d === 'oracle') { l ??= ''; r ??= ''; } // Oracle treats NULL as empty text here
      if (l == null || r == null) return null; // anything joined or added with NULL is NULL
      if (e.op === '||') return asText(l) + asText(r);
      if (d === 'mssql' && e.op === '+' && (typeof l === 'string' || typeof r === 'string')) { // SQL Server: + joins text
        if (typeof l === 'string' && typeof r === 'string') return l + r;
        const s = typeof l === 'string' ? l : r;
        if (s.trim() === '' || isNaN(s)) throw new SqlError(`SQL Server tried to turn the text "${s}" into a number to add it.`, `A real SQL Server database says: Conversion failed when converting the varchar value '${s}' to data type int.`, 'run');
      }
      if (d === 'mysql') { l = looseNumber(l); r = looseNumber(r); } // MySQL quietly reads text as a number
      const a = asNumber(l, e.op); const b = asNumber(r, e.op);
      if (e.op === '+') return round(a + b);
      if (e.op === '-') return round(a - b);
      if (e.op === '*') return round(a * b);
      if (b === 0 && d === 'mysql') return null; // MySQL gives NULL instead of stopping
      if (b === 0) throw new SqlError('Division by zero.', 'A number can\'t be divided by 0, so the database stops the whole query.', 'run');
      return round(a / b);
    }
    case 'neg': { const v = evalExpr(e.expr, row, ctx); return v == null ? null : -asNumber(v, '-'); }
    case 'fn': return callFunction(e, row, ctx);
    case 'var': {
      const d = ctx.db?.dialect;
      if (e.name === '@@version' && (!d || d === 'mysql' || d === 'mssql')) return VERSIONS[d || 'practice'];
      if (e.name !== '@@version') throw new SqlError(`This practice database doesn't know the setting ${e.name}.`, 'The one it knows is @@version.', 'run');
      throw new SqlError(`${DIALECTS[d]} doesn't have @@version.`, 'Only MySQL and SQL Server use @@ names for built-in settings.', 'run');
    }
    case 'case': {
      // Conditions are tried top to bottom; only the chosen value is ever worked out.
      for (const w of e.whens) if (evalExpr(w.cond, row, ctx) === true) return evalExpr(w.then, row, ctx);
      return e.otherwise ? evalExpr(e.otherwise, row, ctx) : null;
    }
    case 'cast': return castValue(evalExpr(e.expr, row, ctx), e.to, e.size);
    case 'sub': {
      const r = execute(ctx.db, e.query);
      if (r.columns.length !== 1) {
        throw new SqlError(`A query used as a single value must give back exactly one column, but this one gives back ${r.columns.length}.`, 'A real PostgreSQL database says: subquery must return only one column', 'run');
      }
      if (r.rows.length > 1) {
        throw new SqlError(`A query used as a single value gave back ${r.rows.length} rows, but it may give back at most one.`, 'A real PostgreSQL database says: more than one row returned by a subquery used as an expression', 'run');
      }
      return r.rows.length ? r.rows[0][0] : null; // no rows: the value is NULL
    }
    case 'like': {
      const v = evalExpr(e.expr, row, ctx); const p = evalExpr(e.pattern, row, ctx);
      if (v == null || p == null) return null;
      const ci = ['mysql', 'mssql'].includes(ctx.db?.dialect);
      const hit = likeRegex(asText(p), ci).test(asText(v));
      return e.neg ? !hit : hit;
    }
    case 'in': {
      const v = evalExpr(e.expr, row, ctx);
      if (v == null) return null;
      let values;
      if (e.sub) {
        const r = execute(ctx.db, e.sub);
        if (r.columns.length !== 1) throw new SqlError(`The query inside IN ( … ) must give back one column, but it gives back ${r.columns.length}.`, '', 'run');
        values = r.rows.map((x) => x[0]);
      } else values = e.list.map((x) => evalExpr(x, row, ctx));
      if (values.some((x) => x != null && sameValue(v, x, ctx.db?.dialect))) return !e.neg;
      if (values.some((x) => x == null)) return null; // "not in a list that holds an unknown" is unknown
      return e.neg;
    }
    case 'not': { const v = evalExpr(e.expr, row, ctx); return v == null ? null : !v; }
    case 'isnull': { const v = evalExpr(e.expr, row, ctx); return e.neg ? v != null : v == null; }
    case 'cmp': {
      let l = evalExpr(e.left, row, ctx); let r = evalExpr(e.right, row, ctx);
      if (l == null || r == null) return null; // comparing with "unknown" is unknown
      if (typeof l === 'number' && typeof r === 'string' && r.trim() !== '' && !isNaN(r)) r = Number(r);
      if (typeof r === 'number' && typeof l === 'string' && l.trim() !== '' && !isNaN(l)) l = Number(l);
      // MySQL and SQL Server compare text ignoring capitals (their usual setting).
      if (['mysql', 'mssql'].includes(ctx.db?.dialect) && typeof l === 'string' && typeof r === 'string') { l = l.toLowerCase(); r = r.toLowerCase(); }
      switch (e.op) {
        case '=': return l === r;
        case '!=': case '<>': return l !== r;
        case '<': return l < r;
        case '>': return l > r;
        case '<=': return l <= r;
        case '>=': return l >= r;
      }
    }
  }
  throw new SqlError('Something in this query could not be worked out.');
}

// LIKE patterns: % is any run of characters (even none), _ is exactly one character.
export function likeRegex(pattern, ci = false) {
  const body = [...pattern].map((c) => (c === '%' ? '.*' : c === '_' ? '.' : c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))).join('');
  return new RegExp(`^${body}$`, ci ? 'si' : 's');
}

// Equality the way = sees it: '18' equals 18, and capitals are ignored in MySQL / SQL Server.
function sameValue(l, r, dialect) {
  if (typeof l === 'number' && typeof r === 'string' && r.trim() !== '' && !isNaN(r)) r = Number(r);
  if (typeof r === 'number' && typeof l === 'string' && l.trim() !== '' && !isNaN(l)) l = Number(l);
  if (['mysql', 'mssql'].includes(dialect) && typeof l === 'string' && typeof r === 'string') return l.toLowerCase() === r.toLowerCase();
  return l === r;
}

// ---------- text and number helpers ----------
const round = (n) => Math.round(n * 1e9) / 1e9;
const asText = (v) => (typeof v === 'boolean' ? (v ? 'true' : 'false') : String(v));
function asNumber(v, op) {
  if (typeof v === 'number') return v;
  if (typeof v === 'string' && v.trim() !== '' && !isNaN(v)) return Number(v);
  if (op === '+') throw new SqlError(`"${v}" is text, and + adds numbers.`, 'To join pieces of text, use || or CONCAT(…). (SQL Server is the odd one out: it uses + for text.)');
  throw new SqlError(`"${v}" is text, so it can't be used with ${op}.`, `${op} works on numbers only.`);
}

// MySQL reads the leading digits of text as a number: '12abc' → 12, 'abc' → 0.
function looseNumber(v) {
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  const m = /^\s*[+-]?(\d+\.?\d*|\.\d+)/.exec(String(v));
  return m ? Number(m[0]) : 0;
}

export const FUNCTIONS = ['CONCAT', 'SUBSTRING', 'SUBSTR', 'LENGTH', 'LEN', 'CHAR_LENGTH', 'UPPER', 'LOWER', 'CAST', 'VERSION', 'COUNT', 'SUM', 'AVG', 'MIN', 'MAX'];

// Which functions each real database has (the practice database has them all).
const FN_IN = {
  SUBSTRING: ['postgresql', 'mysql', 'mssql'],
  SUBSTR: ['postgresql', 'mysql', 'oracle'],
  LENGTH: ['postgresql', 'mysql', 'oracle'],
  LEN: ['mssql'],
  CHAR_LENGTH: ['postgresql', 'mysql'],
  VERSION: ['postgresql', 'mysql'],
};

export const VERSIONS = {
  practice: 'SQL Foundations practice database 1.0',
  postgresql: 'PostgreSQL 16.4 on x86_64-pc-linux-gnu, compiled by gcc (GCC) 12.2.0, 64-bit',
  mysql: '8.0.39',
  mssql: 'Microsoft SQL Server 2022 (RTM) - 16.0.1000.6 (X64) Developer Edition (64-bit) on Linux (Ubuntu 22.04)',
};
const ORACLE_BANNERS = ['Oracle Database 19c Enterprise Edition Release 19.0.0.0.0 - Production'];

function missingFunction(name, d) {
  const real = {
    oracle: `A real Oracle database says: ORA-00904: "${name}": invalid identifier`,
    postgresql: `A real PostgreSQL database says: function ${name.toLowerCase()}(…) does not exist`,
    mysql: `A real MySQL database says: FUNCTION shop.${name} does not exist`,
    mssql: `A real SQL Server database says: '${name}' is not a recognized built-in function name.`,
  }[d];
  return new SqlError(`${DIALECTS[d]} doesn't have a function called ${name}.`, real, 'check');
}

// Summary (aggregate) functions: many rows in, one value out.
export const AGG = ['COUNT', 'SUM', 'AVG', 'MIN', 'MAX'];
const GROUP = Symbol('group'); // the rows behind one output row of a grouped query

function aggregate(e, row, ctx) {
  const group = row[GROUP];
  if (!group) throw new SqlError(`${e.name} summarises many rows, so it can only go in the SELECT list, HAVING or ORDER BY.`, '', 'check');
  if (e.args.length !== 1) throw new SqlError(`${e.name} takes 1 value in its brackets, but got ${e.args.length}.`);
  if (e.args[0].type === 'star') return group.length; // COUNT(*): every row, NULLs and all
  let vals = group.map((r) => evalExpr(e.args[0], r, ctx)).filter((v) => v != null); // NULLs are skipped
  if (e.distinct) vals = [...new Map(vals.map((v) => [JSON.stringify(v), v])).values()];
  if (e.name === 'COUNT') return vals.length;
  if (!vals.length) return null;
  if (e.name === 'MIN') return vals.reduce((a, b) => (compare(a, b) <= 0 ? a : b));
  if (e.name === 'MAX') return vals.reduce((a, b) => (compare(a, b) >= 0 ? a : b));
  const sum = vals.reduce((a, v) => a + asNumber(v, e.name), 0);
  return e.name === 'SUM' ? round(sum) : Math.round((sum / vals.length) * 100) / 100;
}

function callFunction(e, row, ctx) {
  const d = ctx.db?.dialect;
  if (AGG.includes(e.name)) return aggregate(e, row, ctx);
  if (d && FN_IN[e.name] && !FN_IN[e.name].includes(d)) throw missingFunction(e.name, d);
  const args = e.args.map((a) => evalExpr(a, row, ctx));
  const need = (min, max = min) => {
    if (args.length < min || args.length > max) {
      throw new SqlError(`${e.name} takes ${min === max ? min : `${min} or ${max}`} value${max === 1 ? '' : 's'} in its brackets, but got ${args.length}.`);
    }
  };
  switch (e.name) {
    case 'VERSION': need(0); return VERSIONS[d || 'practice'];
    case 'CONCAT':
      if (!args.length) throw new SqlError('CONCAT needs at least one value in its brackets.');
      if (d === 'oracle' && args.length !== 2) throw new SqlError('In Oracle, CONCAT takes exactly 2 values.', 'A real Oracle database says: ORA-00909: invalid number of arguments. Join more pieces with ||.');
      if (d === 'mysql' && args.some((v) => v == null)) return null; // MySQL: any NULL piece makes the whole result NULL
      return args.filter((v) => v != null).map(asText).join(''); // like PostgreSQL: NULLs are skipped
    case 'SUBSTRING': case 'SUBSTR': {
      if (d === 'mssql') need(3); else need(2, 3);
      const [s, start, len] = args;
      if (s == null || start == null || (args.length === 3 && len == null)) return null;
      const text = asText(s);
      const from = Math.trunc(asNumber(start, e.name));
      if (args.length === 3) {
        const n = Math.trunc(asNumber(len, e.name));
        if (n < 0) throw new SqlError(`${e.name} can't take a negative length.`);
        const end = from + n; // positions from..end-1, counting from 1
        return text.slice(Math.max(from, 1) - 1, Math.max(end - 1, 0));
      }
      return text.slice(Math.max(from, 1) - 1);
    }
    case 'LENGTH': case 'LEN': case 'CHAR_LENGTH':
      need(1);
      return args[0] == null ? null : asText(args[0]).length;
    case 'UPPER': need(1); return args[0] == null ? null : asText(args[0]).toUpperCase();
    case 'LOWER': need(1); return args[0] == null ? null : asText(args[0]).toLowerCase();
    default:
      if (d) throw missingFunction(e.name, d);
      throw new SqlError(`This practice database doesn't know a function called ${e.name}.`, `Functions it knows: ${FUNCTIONS.join(', ')}.`);
  }
}

function exprLabel(e) {
  if (e.type === 'col') return e.name.includes('.') ? e.name.split('.').pop() : e.name;
  if (e.type === 'star') return '*';
  if (e.type === 'lit') return e.value === null ? 'NULL' : typeof e.value === 'string' ? `'${e.value}'` : String(e.value);
  if (e.type === 'fn') return `${e.name}(${e.distinct ? 'DISTINCT ' : ''}${e.args.map(exprLabel).join(', ')})`;
  if (e.type === 'bin') return `${exprLabel(e.left)} ${e.op} ${exprLabel(e.right)}`;
  if (e.type === 'neg') return `-${exprLabel(e.expr)}`;
  if (e.type === 'case') return 'case';
  if (e.type === 'cast') return `CAST(${exprLabel(e.expr)} AS ${e.to}${e.size ? `(${e.size})` : ''})`;
  if (e.type === 'sub') return 'subquery';
  if (e.type === 'var') return e.name;
  return 'expr';
}

// What kind of value an expression produces (used by UNION's matching-kinds rule).
function exprKind(e, table) {
  switch (e.type) {
    case 'lit': return kindOf(e.value);
    case 'col': return table.columns.find((c) => c.name === e.name)?.type || 'text';
    case 'fn':
      if (e.name === 'MIN' || e.name === 'MAX') return e.args[0] ? exprKind(e.args[0], table) : 'null';
      return ['LENGTH', 'LEN', 'CHAR_LENGTH', 'COUNT', 'SUM', 'AVG'].includes(e.name) ? 'number' : 'text';
    case 'bin': return e.op === '||' ? 'text' : 'number';
    case 'neg': return 'number';
    case 'cast': return CAST_KINDS[e.to] === 'text' ? 'text' : 'number';
    case 'case': {
      const kinds = [...e.whens.map((w) => w.then), e.otherwise].filter(Boolean).map((x) => exprKind(x, table));
      return kinds.find((k) => k !== 'null') || 'null';
    }
    case 'sub': return 'null'; // not known until it runs, so it fits any column
    case 'var': return 'text';
    default: return 'boolean';
  }
}

// Check every column name inside an expression, so mistakes show up even when no rows match.
function resolveAll(e, table, key) {
  if (!e) return;
  if (e.type === 'col') { e.name = resolveCol(table, key, e.name); return; }
  if (e.type === 'sub') return; // the inner query checks its own names when it runs
  ['left', 'right', 'expr', 'otherwise', 'pattern'].forEach((k) => resolveAll(e[k], table, key));
  [...(e.args || []), ...(e.list || [])].forEach((a) => resolveAll(a, table, key));
  (e.whens || []).forEach((w) => { resolveAll(w.cond, table, key); resolveAll(w.then, table, key); });
}

// Every child expression of e (not looking inside subqueries).
function children(e) {
  if (!e || e.type === 'sub') return [];
  return [e.left, e.right, e.expr, e.otherwise, e.pattern, ...(e.args || []), ...(e.list || []), ...(e.whens || []).flatMap((w) => [w.cond, w.then])].filter(Boolean);
}
const isAgg = (e) => e.type === 'fn' && AGG.includes(e.name);
const hasAgg = (e) => !!e && (isAgg(e) || children(e).some(hasAgg));
// Columns used outside any summary function (they must be grouped on).
function bareCols(e, out = []) {
  if (!e || isAgg(e)) return out;
  if (e.type === 'col') out.push(e.name);
  children(e).forEach((c) => bareCols(c, out));
  return out;
}

// FROM a JOIN b ON … : glue each row of a to every row of b that the ON condition accepts.
function buildJoin(db, core, key, table) {
  const qual = (t, a) => t.columns.map((c) => ({ name: `${a}.${c.name}`, short: c.name, type: c.type }));
  const prefix = (r, a) => Object.fromEntries(Object.entries(r).map(([k, v]) => [`${a}.${k}`, v]));
  const aliasA = core.alias || key;
  let cols = qual(table, aliasA);
  let rows = table.rows.map((r) => prefix(r, aliasA));
  const names = [key];
  for (const j of core.joins) {
    const src = sourceFor(db, j.table);
    const a = j.alias || src.key;
    const jcols = qual(src.table, a);
    const combined = { columns: [...cols, ...jcols], rows: [], isJoin: true };
    const ctx = { table: combined, name: [...names, src.key].join(' + '), db };
    resolveAll(j.on, combined, ctx.name);
    const out = [];
    for (const l of rows) {
      let hit = false;
      for (const rr of src.table.rows) {
        const m = { ...l, ...prefix(rr, a) };
        if (evalExpr(j.on, m, ctx) === true) { out.push(m); hit = true; }
      }
      if (!hit && j.type === 'left') out.push({ ...l, ...Object.fromEntries(jcols.map((c) => [c.name, null])) }); // no partner: NULLs
    }
    cols = combined.columns; rows = out; names.push(src.key);
  }
  return { key: names.join(' + '), table: { columns: cols, rows, isJoin: true } };
}

function compare(a, b) {
  if (a == null && b == null) return 0;
  if (a == null) return -1;
  if (b == null) return 1;
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  return String(a).localeCompare(String(b));
}

// Oracle-style one-row helper table, available in every practice database.
const DUAL = { columns: [{ name: 'DUMMY', type: 'text' }], rows: [{ DUMMY: 'X' }] };

function sourceFor(db, name) {
  if (name === null) return { key: null, table: { columns: [], rows: [{}] } }; // SELECT without FROM: one row
  const k = Object.keys(db.tables).find((t) => t.toLowerCase() === name.toLowerCase());
  if (k) return { key: k, table: db.tables[k] };
  const d = db.dialect;
  if (name.toLowerCase() === 'dual' && (!d || d === 'oracle' || d === 'mysql')) return { key: 'dual', table: DUAL };
  if (d) {
    const sysCatalog = catalog(db);
    const lower = name.toLowerCase();
    if (Object.hasOwn(sysCatalog, lower)) return { key: name, table: sysCatalog[lower] };
  }
  return findTable(db, name);
}

// ---------- the built-in tables where a database describes itself ----------
const INT_COLS = ['id', 'product_id', 'quantity', 'listed', 'retired'];
function typeName(d, col) {
  const k = col.type === 'number' ? (INT_COLS.includes(col.name) ? 'int' : 'dec') : col.type;
  return {
    postgresql: { int: 'integer', dec: 'numeric', text: 'character varying', date: 'date' },
    mysql: { int: 'int', dec: 'decimal', text: 'varchar', date: 'date' },
    mssql: { int: 'int', dec: 'decimal', text: 'varchar', date: 'date' },
    oracle: { int: 'NUMBER', dec: 'NUMBER', text: 'VARCHAR2', date: 'DATE' },
  }[d][k];
}
const text = (...names) => names.map((n) => ({ name: n, type: 'text' }));

function catalog(db) {
  const d = db.dialect;
  const user = Object.entries(db.tables);
  if (d === 'oracle') {
    const up = (s) => s.toUpperCase();
    return {
      all_tables: {
        columns: text('OWNER', 'TABLE_NAME'),
        rows: [...user.map(([n]) => ({ OWNER: 'SHOP', TABLE_NAME: up(n) })), { OWNER: 'SYS', TABLE_NAME: 'DUAL' }, { OWNER: 'SYSTEM', TABLE_NAME: 'HELP' }],
      },
      all_tab_columns: {
        columns: text('OWNER', 'TABLE_NAME', 'COLUMN_NAME', 'DATA_TYPE'),
        rows: [...user.flatMap(([n, t]) => t.columns.map((c) => ({ OWNER: 'SHOP', TABLE_NAME: up(n), COLUMN_NAME: up(c.name), DATA_TYPE: typeName(d, c) }))), { OWNER: 'SYS', TABLE_NAME: 'DUAL', COLUMN_NAME: 'DUMMY', DATA_TYPE: 'VARCHAR2' }],
      },
      v$version: { columns: text('BANNER'), rows: ORACLE_BANNERS.map((b) => ({ BANNER: b })) },
    };
  }
  // information_schema: PostgreSQL names its columns in small letters, MySQL and SQL Server in capitals.
  const C = d === 'postgresql' ? (s) => s : (s) => s.toUpperCase();
  const schema = { postgresql: 'public', mysql: 'shop', mssql: 'dbo' }[d];
  const self = d === 'mysql' ? ['TABLES', 'COLUMNS'] : ['tables', 'columns'];
  const sysTables = {
    postgresql: [['information_schema', 'tables', 'VIEW'], ['information_schema', 'columns', 'VIEW'], ['pg_catalog', 'pg_class', 'BASE TABLE'], ['pg_catalog', 'pg_type', 'BASE TABLE']],
    mysql: [['information_schema', 'TABLES', 'SYSTEM VIEW'], ['information_schema', 'COLUMNS', 'SYSTEM VIEW'], ['mysql', 'db', 'BASE TABLE'], ['mysql', 'help_topic', 'BASE TABLE']],
    mssql: [], // SQL Server lists only the tables of the current database here
  }[d];
  const tRow = (s, n, type) => ({ [C('table_schema')]: s, [C('table_name')]: n, [C('table_type')]: type });
  const cRow = (s, n, col, type) => ({ [C('table_schema')]: s, [C('table_name')]: n, [C('column_name')]: col, [C('data_type')]: type });
  const textType = typeName(d, { name: '', type: 'text' });
  return {
    'information_schema.tables': {
      columns: text(C('table_schema'), C('table_name'), C('table_type')),
      rows: [...user.map(([n]) => tRow(schema, n, 'BASE TABLE')), ...sysTables.map(([s, n, t]) => tRow(s, n, t))],
    },
    'information_schema.columns': {
      columns: text(C('table_schema'), C('table_name'), C('column_name'), C('data_type')),
      rows: [
        ...user.flatMap(([n, t]) => t.columns.map((c) => cRow(schema, n, c.name, typeName(d, c)))),
        ...(d === 'mssql' ? [] : [C('table_schema'), C('table_name'), C('table_type')].map((c) => cRow('information_schema', self[0], c, textType))),
      ],
    },
  };
}

const kindOf = (v) => (v === null ? 'null' : typeof v === 'number' ? 'number' : typeof v === 'boolean' ? 'boolean' : 'text');
const kindWord = { number: 'a number', text: 'text', boolean: 'true/false', date: 'a date' };

// Resolve one SELECT: its source table, output columns (with their kind), and WHERE-filtered rows.
function prepareCore(db, core) {
  let { key, table } = sourceFor(db, core.table);
  if (core.joins?.length) ({ key, table } = buildJoin(db, core, key, table));
  else if (core.alias) table = { ...table, alias: core.alias };
  const ctx = { table, name: key, db };
  const out = [];
  for (const item of core.columns) {
    if (item.star) {
      if (key === null) throw new SqlError('SELECT * needs a table to take the columns from.', 'Add FROM and a table name.');
      table.columns.forEach((c) => out.push({ label: c.short || c.name, expr: { type: 'col', name: c.name }, source: c.name, kind: c.type }));
    } else {
      resolveAll(item.expr, table, key);
      const kind = exprKind(item.expr, table);
      out.push({ label: item.alias || exprLabel(item.expr), expr: item.expr, source: item.expr.type === 'col' ? item.expr.name : null, kind });
    }
  }
  resolveAll(core.where, table, key);
  if (hasAgg(core.where)) {
    throw new SqlError('Summary functions like COUNT or MAX can\'t go in WHERE.', 'WHERE looks at one row at a time. To keep only some groups, use HAVING after GROUP BY.', 'check');
  }
  let rows = table.rows.map((r, idx) => ({ r, idx }));
  if (core.where) rows = rows.filter(({ r }) => evalExpr(core.where, r, ctx) === true);

  // Grouping: each group of rows becomes one output row.
  const groupBy = core.groupBy || [];
  if (groupBy.length || core.having || out.some((o) => hasAgg(o.expr))) {
    groupBy.forEach((g) => resolveAll(g, table, key));
    resolveAll(core.having, table, key);
    const grouped = new Set(groupBy.filter((g) => g.type === 'col').map((g) => g.name));
    for (const o of out) {
      const stray = bareCols(o.expr).find((c) => !grouped.has(c));
      if (stray) {
        const short = stray.split('.').pop();
        throw new SqlError(
          `"${short}" must be listed in GROUP BY, or sit inside a summary function such as COUNT or MAX.`,
          `Each group becomes one row, so a column that differs inside a group has no single value to show. A real PostgreSQL database says: column "${short}" must appear in the GROUP BY clause or be used in an aggregate function`,
          'check',
        );
      }
    }
    const groups = new Map();
    for (const { r, idx } of rows) {
      const k = JSON.stringify(groupBy.map((g) => evalExpr(g, r, ctx)));
      if (!groups.has(k)) groups.set(k, { idx, members: [] });
      groups.get(k).members.push(r);
    }
    if (!groupBy.length && !groups.size) groups.set('[]', { idx: 0, members: [] }); // COUNT of nothing is 0
    rows = [...groups.values()].map((g) => ({ r: { ...(g.members[0] || {}), [GROUP]: g.members }, idx: g.idx }));
    if (core.having) rows = rows.filter(({ r }) => evalExpr(core.having, r, ctx) === true);
  }
  return { key, table, ctx, out, rows, distinct: core.distinct };
}

function dedupe(rows) {
  const seen = new Set();
  return rows.filter((row) => { const k = JSON.stringify(row.values); if (seen.has(k)) return false; seen.add(k); return true; });
}

export function execute(db, sql) {
  const q = typeof sql === 'string' ? parse(sql, db.dialect) : sql;
  try {
    return run(db, q);
  } catch (err) {
    if (err instanceof SqlError && !err.stage) err.stage = 'run';
    throw err;
  }
}

function run(db, q) {
  const parts = q.parts || [q];
  const cores = parts.map((p) => prepareCore(db, p));
  if (cores.length > 1) return executeUnion(q, cores);
  const { key, ctx, out } = cores[0];
  let { rows } = cores[0];
  if (q.orderBy.length) {
    rows.sort((a, b) => {
      for (const { expr, dir } of q.orderBy) {
        let ea = expr; let eb = expr;
        if (expr.type === 'lit' && typeof expr.value === 'number') { // ORDER BY 2 → second output column
          const n = expr.value;
          if (!Number.isInteger(n) || n < 1) throw new SqlError(`ORDER BY ${n} isn't a column position.`, 'Positions are whole numbers starting at 1: the first column in your SELECT list is 1.');
          const target = out[n - 1];
          if (!target) throw new SqlError(`ORDER BY ${n} asks for column number ${n}, but the SELECT list only has ${out.length} column${out.length === 1 ? '' : 's'}.`, `Use a number from 1 to ${out.length}.`);
          ea = eb = target.expr;
        } else if (expr.type === 'col') {
          const alias = out.find((o) => o.label.toLowerCase() === expr.name.toLowerCase());
          if (alias) ea = eb = alias.expr; // ORDER BY a label made with AS
        }
        const c = compare(evalExpr(ea, a.r, ctx), evalExpr(eb, b.r, ctx));
        if (c) return dir === 'DESC' ? -c : c;
      }
      return a.idx - b.idx;
    });
  }
  let result = rows.map(({ r, idx }) => ({ idx, values: out.map((o) => evalExpr(o.expr, r, ctx)) }));
  if (cores[0].distinct) result = dedupe(result);
  if (q.limit != null) result = result.slice(0, q.limit);

  return {
    table: key,
    columns: out.map((o) => o.label),
    sourceColumns: out.map((o) => o.source),
    rows: result.map((r) => r.values),
    rowIndexes: result.map((r) => r.idx),
    rowParts: result.map(() => 0),
  };
}

// UNION: check the two rules, stack the results, remove repeats unless ALL, then sort and limit.
function executeUnion(q, cores) {
  const width = cores[0].out.length;
  cores.forEach((c, k) => {
    if (k && c.out.length !== width) {
      throw new SqlError(
        `Each SELECT in a UNION must have the same number of columns. The first SELECT has ${width}, but SELECT number ${k + 1} has ${c.out.length}.`,
        'Add or remove columns until they match. NULL is a handy placeholder.',
        'check',
      );
    }
  });
  for (let i = 0; i < width; i++) {
    const kinds = cores.map((c) => (c.out[i].kind === 'date' ? 'text' : c.out[i].kind));
    const real = kinds.filter((x) => x !== 'null');
    const clash = real.find((x) => x !== real[0]);
    if (clash) {
      throw new SqlError(
        `Column ${i + 1} holds ${kindWord[real[0]]} in one SELECT but ${kindWord[clash]} in another. In a UNION, each column must hold the same kind of value in every SELECT.`,
        'Put a value of the matching kind in that position, or use NULL, which fits any kind.',
        'check',
      );
    }
  }

  let acc = [];
  cores.forEach((c, k) => {
    let rows = c.rows.map(({ r, idx }) => ({ part: k, idx, values: c.out.map((o) => evalExpr(o.expr, r, c.ctx)) }));
    if (c.distinct) rows = dedupe(rows);
    acc = acc.concat(rows);
    if (k > 0 && !q.all[k - 1]) acc = dedupe(acc);
  });

  const labels = cores[0].out.map((o) => o.label);
  if (q.orderBy.length) {
    const keys = q.orderBy.map(({ expr, dir }) => {
      let pos = -1;
      if (expr.type === 'lit' && typeof expr.value === 'number') {
        const n = expr.value;
        if (!Number.isInteger(n) || n < 1 || n > width) throw new SqlError(`ORDER BY ${n} asks for column number ${n}, but the SELECT lists only have ${width} column${width === 1 ? '' : 's'}.`, `Use a number from 1 to ${width}.`);
        pos = n - 1;
      } else if (expr.type === 'col') {
        pos = labels.findIndex((l) => l.toLowerCase() === expr.name.toLowerCase());
      }
      if (pos < 0) throw new SqlError('After a UNION, ORDER BY can only use the column names of the first SELECT, or column positions.', `Try ORDER BY 1, or ORDER BY ${labels[0]}.`);
      return { pos, dir };
    });
    acc = acc.map((row, i) => ({ ...row, order: i }));
    acc.sort((a, b) => {
      for (const { pos, dir } of keys) {
        const c = compare(a.values[pos], b.values[pos]);
        if (c) return dir === 'DESC' ? -c : c;
      }
      return a.order - b.order;
    });
  }
  if (q.limit != null) acc = acc.slice(0, q.limit);

  return {
    table: cores.map((c) => c.key ?? '(no table)').join(' + '),
    columns: labels,
    sourceColumns: cores[0].out.map((o) => o.source),
    rows: acc.map((r) => r.values),
    rowIndexes: acc.map((r) => r.idx),
    rowParts: acc.map((r) => r.part),
  };
}

// For teaching WHERE: run the query, and also report the WHERE verdict for every
// row of the table (true = kept, false = dropped, null = unknown, also dropped).
export function evaluateRows(db, sql) {
  const q = parse(sql);
  const result = execute(db, q);
  const { key, table } = findTable(db, q.table);
  const ctx = { table, name: key, db };
  const verdicts = table.rows.map((r) => (q.where ? evalExpr(q.where, r, ctx) : true));
  return { ...result, verdicts, allRows: table.rows, allColumns: table.columns.map((c) => c.name) };
}

// ---------- rendering helpers ----------
export function escapeHtml(v) {
  return String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function formatValue(v) {
  if (v === null || v === undefined) return '<span class="null">NULL</span>';
  if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
  return escapeHtml(v);
}

export function renderTable(columns, rows, { caption = '', className = '' } = {}) {
  if (!rows.length) {
    return `<div class="table-wrap"><table class="data ${className}">${caption ? `<caption>${escapeHtml(caption)}</caption>` : ''}<thead><tr>${columns.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead></table><div class="empty-result">No rows came back.</div></div>`;
  }
  return `<div class="table-wrap"><table class="data ${className}">${caption ? `<caption>${escapeHtml(caption)}</caption>` : ''}
    <thead><tr>${columns.map((c) => `<th>${escapeHtml(c)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map((r) => `<tr>${r.map((v) => `<td class="${v == null ? 'null' : ''}">${formatValue(v)}</td>`).join('')}</tr>`).join('')}</tbody>
  </table></div>`;
}

// Syntax colouring for display only (input is escaped first).
export function highlightSql(sql) {
  let out = '';
  let i = 0;
  while (i < sql.length) {
    const rest = sql.slice(i);
    let m;
    if ((m = /^'(?:[^']|'')*'?/.exec(rest)) && rest[0] === "'") {
      out += `<span class="str">${escapeHtml(m[0])}</span>`;
    } else if ((m = /^(?:--|#)[^\n]*/.exec(rest)) || (m = /^\/\*[\s\S]*?(?:\*\/|$)/.exec(rest))) {
      out += `<span class="cmt">${escapeHtml(m[0])}</span>`;
    } else if ((m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(rest))) {
      const up = m[0].toUpperCase();
      const isFn = FUNCTIONS.includes(up) && /^\s*\(/.test(rest.slice(m[0].length));
      out += KEYWORDS.has(up) ? `<span class="kw">${m[0]}</span>` : isFn ? `<span class="fn">${m[0]}</span>` : `<span class="ident">${m[0]}</span>`;
    } else if ((m = /^\d+(?:\.\d+)?/.exec(rest))) {
      out += `<span class="num">${m[0]}</span>`;
    } else {
      m = [rest[0]];
      out += escapeHtml(rest[0]);
    }
    i += m[0].length;
  }
  return out;
}
