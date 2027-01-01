import { FullLesson } from '../../types/schema';

export const m07DabsCicd: FullLesson = {
  id: 'm07-l3',
  moduleNumber: '07',
  moduleTitle: 'Orchestration & DataOps',
  lessonNumber: 3,
  totalInModule: 4,
  title: 'Databricks Asset Bundles (DABs) & CI/CD Promotion',
  subtitle: 'Deploy jobs, pipelines, and Unity Catalog assets from Dev → Staging → Prod.',
  duration: '10 min',
  difficulty: 'Intermediate',
  examTag: 'Databricks Pro',
  youWillLearn: [
    'How DABs define infrastructure as code',
    'How CI/CD promotes assets across environments',
    'How to structure dev/stage/prod targets',
    'How to validate with PR checks',
  ],
  steps: [
    {
      id: 'dabs-definition',
      shortTitle: 'DABs Definition',
      headline: 'DABs define Databricks infrastructure as YAML code.',
      paragraphs: [
        'Databricks Asset Bundles (DABs) version-control jobs, pipelines, and access controls.',
        'A single databricks.yml defines targets for dev, stage, and prod environments.',
      ],
      keyInsight: 'DABs enable infrastructure as code for Databricks assets.',
      kpis: [
        { label: 'FORMAT', value: 'YAML', tone: 'default', note: 'databricks.yml' },
        { label: 'VERSION CONTROLLED', value: 'Yes', tone: 'good', note: 'Git' },
        { label: 'TARGETS', value: 'Dev / Stage / Prod', tone: 'default', note: 'Multi-env' },
      ],
      code: {
        language: 'yaml',
        title: 'databricks.yml',
        snippet: `bundle:
  name: orders_pipeline
  target: dev

targets:
  dev:
    mode: development
  prod:
    mode: production

resources:
  jobs:
    orders_etl:
      name: Orders ETL
      tasks:
        - task_id: ingest
          notebook_task:
            notebook_path: ./src/ingest.py`,
      },
      diagram: {
        nodes: [
          { id: 'yml', label: 'databricks.yml', sublabel: 'Infrastructure as code', shape: 'block', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'YAML', badgeTone: 'sky', definition: 'DABs define jobs, pipelines, and access in YAML.', description: 'Version-controlled infrastructure definition.', codeExamples: [], alternatives: [], relatedConcepts: ['databricks.yml', 'iac'] },
          { id: 'targets', label: 'Targets', sublabel: 'Dev / Stage / Prod', shape: 'stack', tone: 'sage', x: 475, y: 245, w: 150, h: 36, badge: 'MULTI-ENV', badgeTone: 'sage', definition: 'Multiple targets enable environment promotion.', description: 'Same code, different target configurations.', codeExamples: [], alternatives: [], relatedConcepts: ['targets', 'multi-env'] },
          { id: 'git', label: 'Git', sublabel: 'Version control', shape: 'cylinder', tone: 'sage', x: 745, y: 245, w: 140, h: 34, badge: 'VERSIONED', badgeTone: 'sage', definition: 'DABs configs live in Git.', description: 'Changes tracked, reviewed, and deployed via CI/CD.', codeExamples: [], alternatives: [], relatedConcepts: ['git', 'version control'] },
        ],
        edges: [
          { id:'e1', from:'yml', to:'targets', color:'blue', packets:2 },
          { id:'e2', from:'targets', to:'git', color:'green', packets:2 },
        ],
        legend: [
          { color:'blue', label:'Define' },
          { color:'green', label:'Version' },
        ],
      },
    },
    {
      id: 'cicd-promotion',
      shortTitle: 'CI/CD Promotion',
      headline: 'Promote assets from Dev → Stage → Prod via CI/CD.',
      paragraphs: [
        'CI pipelines validate changes in Dev, then promote to Stage and Prod.',
        'Production deployments require approval gates and audit trails.',
      ],
      keyInsight: 'Automated promotion with manual approval for production.',
      kpis: [
        { label: 'PROMOTION', value: 'Dev → Stage → Prod', tone: 'default', note: 'Pipeline' },
        { label: 'APPROVAL', value: 'Prod gate', tone: 'default', note: 'Manual' },
        { label: 'AUDIT', value: 'Full trail', tone: 'good', note: 'Who, what, when' },
      ],
      code: {
        language: 'yaml',
        title: 'GitHub Actions DABs deploy',
        snippet: `jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - run: databricks bundle deploy --target prod
        env:
          DATABRICKS_TOKEN: \${{ secrets.PROD_TOKEN }}
        if: github.ref == 'refs/heads/main'`,
      },
      diagram: {
        nodes: [
          { id: 'dev', label: 'Dev', sublabel: 'Development target', shape: 'block', tone: 'sky', x: 185, y: 160, w: 135, h: 32, badge: 'DEV', badgeTone: 'sky', definition: 'Developers test changes in Dev target.', description: 'Fast iteration, no production impact.', codeExamples: [], alternatives: [], relatedConcepts: ['dev', 'development'] },
          { id: 'stage', label: 'Stage', sublabel: 'Staging target', shape: 'block', tone: 'amber', x: 185, y: 280, w: 135, h: 32, badge: 'STAGE', badgeTone: 'amber', definition: 'Stage validates changes before Prod.', description: 'Integration testing in production-like env.', codeExamples: [], alternatives: [], relatedConcepts: ['stage', 'staging'] },
          { id: 'prod', label: 'Prod', sublabel: 'Production target', shape: 'block', tone: 'sage', x: 475, y: 245, w: 140, h: 36, badge: 'PROD', badgeTone: 'sage', definition: 'Production requires approval gate.', description: 'Manual approval before deployment.', codeExamples: [], alternatives: [], relatedConcepts: ['prod', 'approval'] },
          { id: 'ci', label: 'CI Pipeline', sublabel: 'GitHub Actions', shape: 'hexagon', tone: 'sage', x: 745, y: 245, w: 140, h: 36, badge: 'AUTOMATED', badgeTone: 'sage', definition: 'CI automates promotion across targets.', description: 'Tests run, then deploy on approval.', codeExamples: [], alternatives: [], relatedConcepts: ['ci', 'automation'] },
        ],
        edges: [
          { id:'e1', from:'dev', to:'stage', color:'blue', packets:2 },
          { id:'e2', from:'stage', to:'prod', color:'amber', packets:2 },
          { id:'e3', from:'prod', to:'ci', color:'green', packets:2 },
        ],
        legend: [
          { color:'blue', label:'Dev → Stage' },
          { color:'amber', label:'Stage → Prod' },
          { color:'green', label:'CI automation' },
        ],
      },
    },
    {
      id: 'pr-validation',
      shortTitle: 'PR Validation',
      headline: 'Pull requests trigger validation before merge.',
      paragraphs: [
        'PRs trigger DABs validate and test runs in Dev target.',
        'Changes merge only after validation passes.',
      ],
      keyInsight: 'PR validation catches issues before they reach production.',
      kpis: [
        { label: 'VALIDATION', value: 'On every PR', tone: 'good', note: 'Automated' },
        { label: 'MERGE GATE', value: 'Pass required', tone: 'good', note: 'Blocking' },
        { label: 'FEEDBACK', value: 'Minutes', tone: 'good', note: 'Fast' },
      ],
      code: {
        language: 'yaml',
        title: 'PR validate job',
        snippet: `jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - run: databricks bundle validate --target dev
      - run: databricks bundle run etl_job --target dev`,
      },
      diagram: {
        nodes: [
          { id: 'pr', label: 'Pull Request', sublabel: 'Code change', shape: 'block', tone: 'sky', x: 185, y: 245, w: 140, h: 34, badge: 'PENDING', badgeTone: 'sky', definition: 'PR proposes infrastructure changes.', description: 'Changes await validation before merge.', codeExamples: [], alternatives: [], relatedConcepts: ['pull request', 'pending'] },
          { id: 'validate', label: 'Validate', sublabel: 'DABs validate + run', shape: 'hexagon', tone: 'sage', x: 475, y: 245, w: 150, h: 36, badge: 'TESTING', badgeTone: 'sage', definition: 'CI validates DABs config in Dev target.', description: 'Catches syntax and logic errors early.', codeExamples: [], alternatives: [], relatedConcepts: ['validate', 'test'] },
          { id: 'merge', label: 'Merge', sublabel: 'After validation', shape: 'stack', tone: 'sage', x: 745, y: 245, w: 135, h: 34, badge: 'APPROVED', badgeTone: 'sage', definition: 'Merge only after validation passes.', description: 'Protected branch requires green CI.', codeExamples: [], alternatives: [], relatedConcepts: ['merge', 'approved'] },
        ],
        edges: [
          { id:'e1', from:'pr', to:'validate', color:'blue', packets:2 },
          { id:'e2', from:'validate', to:'merge', color:'green', packets:2 },
        ],
        legend: [
          { color:'blue', label:'Proposed' },
          { color:'green', label: 'Validated' },
        ],
      },
    },
  ],
};
