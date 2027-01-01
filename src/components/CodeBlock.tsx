import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

export type CodeLanguage = 'sql' | 'python' | 'yaml' | 'json' | 'scala' | 'bash';

interface CodeBlockProps {
  title?: string;
  language: CodeLanguage;
  snippet: string;
}

const SQL_KEYWORDS = new Set([
  'SELECT', 'FROM', 'WHERE', 'GROUP', 'BY', 'ORDER', 'LIMIT', 'JOIN', 'LEFT', 'RIGHT',
  'INNER', 'OUTER', 'FULL', 'ON', 'AS', 'AND', 'OR', 'NOT', 'IN', 'IS', 'NULL', 'CASE',
  'WHEN', 'THEN', 'ELSE', 'END', 'WITH', 'UNION', 'ALL', 'DISTINCT', 'HAVING', 'BETWEEN',
  'CREATE', 'REPLACE', 'REFRESH', 'TEMP', 'TEMPORARY', 'TABLE', 'VIEW', 'MATERIALIZED',
  'STREAMING', 'LIVE', 'CATALOG', 'SCHEMA', 'VOLUME', 'SHARE', 'RECIPIENT', 'FUNCTION',
  'USING', 'DELTA', 'CLUSTER', 'PARTITIONED', 'LOCATION', 'COMMENT', 'TBLPROPERTIES',
  'OPTIMIZE', 'ZORDER', 'VACUUM', 'RETAIN', 'HOURS', 'DRY', 'RUN', 'ANALYZE', 'COMPUTE',
  'MERGE', 'INTO', 'MATCHED', 'UPDATE', 'SET', 'INSERT', 'VALUES', 'DELETE', 'ALTER',
  'DROP', 'ADD', 'COLUMN', 'ROW', 'FILTER', 'MASK', 'GRANT', 'REVOKE', 'TO', 'OWNER',
  'VERSION', 'TIMESTAMP', 'OF', 'DESCRIBE', 'HISTORY', 'DETAIL', 'EXTENDED', 'FORMATTED',
  'EXPLAIN', 'RESTORE', 'CLONE', 'SHALLOW', 'DEEP', 'COPY', 'APPLY', 'CHANGES', 'KEYS',
  'SEQUENCE', 'STORED', 'SCD', 'TYPE', 'CONSTRAINT', 'EXPECT', 'VIOLATION', 'FAIL', 'ENABLE',
  'PREDICTIVE', 'OPTIMIZATION', 'EXISTS', 'IF', 'STREAM', 'CLOUD_FILES', 'LIST', 'TRUE',
  'FALSE', 'DATE', 'STRING', 'INT', 'BIGINT', 'DOUBLE', 'BOOLEAN', 'STRUCT', 'ARRAY',
  'INTERVAL', 'CURRENT_TIMESTAMP', 'SUM', 'COUNT', 'AVG', 'MIN', 'MAX', 'DATE_TRUNC',
]);

const PY_KEYWORDS = new Set([
  'import', 'from', 'as', 'def', 'class', 'return', 'for', 'in', 'if', 'elif', 'else',
  'try', 'except', 'with', 'True', 'False', 'None', 'and', 'or', 'not', 'lambda', 'yield',
  'spark', 'dlt', 'F', 'col', 'lit', 'when', 'broadcast', 'read', 'readStream', 'write',
  'writeStream', 'format', 'option', 'options', 'load', 'save', 'saveAsTable', 'table',
  'toTable', 'trigger', 'groupBy', 'agg', 'join', 'filter', 'where', 'select', 'drop',
  'withColumn', 'withWatermark', 'window', 'partitionBy', 'repartition', 'coalesce',
  'orderBy', 'cache', 'persist', 'explain', 'conf', 'sql', 'display', 'print',
]);

const SCALA_KEYWORDS = new Set([
  'val', 'var', 'def', 'object', 'class', 'trait', 'import', 'extends', 'new', 'match',
  'case', 'if', 'else', 'for', 'yield', 'return', 'true', 'false', 'null', 'Option',
  'spark', 'df', 'Seq', 'Map', 'List',
]);

const BASH_KEYWORDS = new Set([
  'databricks', 'bundle', 'validate', 'deploy', 'run', 'dbt', 'build', 'test', 'seed',
  'git', 'export', 'curl', 'python', 'pip', 'npm', 'cd', 'ls', 'echo', 'cat', 'jq',
]);

function renderHighlightedLine(line: string, lang: CodeLanguage) {
  const trimmed = line.trimStart();
  if (
    (lang === 'sql' && trimmed.startsWith('--')) ||
    ((lang === 'python' || lang === 'yaml' || lang === 'bash') && trimmed.startsWith('#')) ||
    (lang === 'scala' && trimmed.startsWith('//'))
  ) {
    return <span className="text-[#6F7872] italic">{line}</span>;
  }

  const tokens = line.split(
    /("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\b\d+(?:\.\d+)?\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g
  );

  return tokens.map((tok, i) => {
    if (!tok) return null;
    if ((tok.startsWith('"') && tok.endsWith('"')) || (tok.startsWith("'") && tok.endsWith("'"))) {
      return (
        <span key={i} className="text-[#1E6B43]">
          {tok}
        </span>
      );
    }
    if (/^\d+(?:\.\d+)?$/.test(tok)) {
      return (
        <span key={i} className="text-[#B45309]">
          {tok}
        </span>
      );
    }
    const isKeyword =
      (lang === 'sql' && SQL_KEYWORDS.has(tok.toUpperCase())) ||
      (lang === 'python' && PY_KEYWORDS.has(tok)) ||
      (lang === 'scala' && SCALA_KEYWORDS.has(tok)) ||
      (lang === 'bash' && BASH_KEYWORDS.has(tok));
    if (isKeyword) {
      return (
        <span key={i} className="text-[#2B5B84] font-medium">
          {tok}
        </span>
      );
    }
    if (lang === 'yaml' && trimmed.startsWith(`${tok}:`)) {
      return (
        <span key={i} className="text-[#5B3A9B] font-medium">
          {tok}
        </span>
      );
    }
    return <span key={i}>{tok}</span>;
  });
}

export function CodeBlock({ title, language, snippet }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard?.writeText(snippet.trim()).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const lines = snippet.trim().split('\n');

  return (
    <div className="rounded-lg border-[1.5px] border-[#1F2421] bg-[#FFFFFF] overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-[#F3EFE6] border-b border-[#E2DBD0]">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#525954]">
            {language}
          </span>
          {title && (
            <>
              <span className="text-[#C8C0B2]" aria-hidden="true">·</span>
              <span className="text-[11px] font-medium text-[#1F2421] truncate">{title}</span>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono text-[#525954] hover:text-[#1F2421] hover:bg-[#EAE4D8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="Copy code snippet"
        >
          {copied ? <Check className="w-3 h-3 text-[#1E6B43]" /> : <Copy className="w-3 h-3" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="p-3 overflow-x-auto text-[11.5px] leading-[1.55] font-mono text-[#1F2421] bg-[#FFFEFB]">
        <code>
          {lines.map((line, idx) => (
            <div key={idx} className="whitespace-pre">
              {renderHighlightedLine(line, language)}
            </div>
          ))}
        </code>
      </pre>
    </div>
  );
}
