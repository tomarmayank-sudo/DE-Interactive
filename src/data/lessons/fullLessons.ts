import { FullLesson } from '../../types/schema';
import { m01OltpVsOlap } from './m01_oltp_vs_olap';
import { m01RowVsColumnar } from './m01_row_vs_columnar';
import { m01StarSchemaScd } from './m01_star_schema_scd';
import { m01WarehouseLakeLakehouse } from './m01_warehouse_lake_lakehouse';
import { m02CatalystOptimizerTungsten } from './m02_catalyst_optimizer_tungsten';
import { m02DriverExecutorsDag } from './m02_driver_executors_dag';
import { m02LazyEvaluationNarrowWide } from './m02_lazy_evaluation_narrow_wide';
import { m02PhotonVectorizedExecution } from './m02_photon_vectorized_execution';
import { m02ShuffleSkewAqe } from './m02_shuffle_skew_aqe';
import { m03CloudObjectStorage } from './m03_cloud_object_storage';
import { m03DeletionVectorsUniform } from './m03_deletion_vectors_uniform';
import { m03DeltaLogAcid } from './m03_delta_log_acid';
import { m03TimeTravelVacuum } from './m03_time_travel_vacuum';
import { m04AutoLoaderStreaming } from './m04_autoloader_streaming';
import { m04BatchMicroBatchTrigger } from './m04_batch_microbatch_trigger';
import { m04KafkaCdcApplyChanges } from './m04_kafka_cdc_apply_changes';
import { m04WatermarksLateData } from './m04_watermarks_late_data';
import { m05DbtOnDatabricks } from './m05_dbt_on_databricks';
import { m05IncrementalMerge } from './m05_incremental_merge';
import { m05LakeflowDlt } from './m05_lakeflow_dlt';
import { m05MedallionArchitecture } from './m05_medallion_architecture';
import { m06ClusteringStrategies } from './m06_clustering_strategies';
import { m06FiveSsPerformance } from './m06_five_ss_performance';
import { m06JoinStrategies } from './m06_join_strategies';
import { m06OptimizeCaching } from './m06_optimize_caching';
import { m07ComputeSelection } from './m07_compute_selection';
import { m07DabsCicd } from './m07_dabs_cicd';
import { m07LakeflowJobs } from './m07_lakeflow_jobs';
import { m07QualityQuarantine } from './m07_quality_quarantine';
import { m08LineageSharingFederation } from './m08_lineage_sharing_federation';
import { m08ManagedExternalVolumes } from './m08_managed_external_volumes';
import { m08RbacRowFiltersMasks } from './m08_rbac_row_filters_masks';
import { m08UnityCatalog } from './m08_unity_catalog';
import { m09LakehouseMonitoringDrift } from './m09_lakehouse_monitoring_drift';
import { m09SparkUiPlans } from './m09_spark_ui_plans';
import { m09SystemTablesFinops } from './m09_system_tables_finops';
import { m10EnterpriseDataMesh } from './m10_enterprise_data_mesh';
import { m10FraudFeatureStore } from './m10_fraud_feature_store';
import { m10LakehouseAiVectorSearch } from './m10_lakehouse_ai_vector_search';
import { m10PetabyteClickstream } from './m10_petabyte_clickstream';
import { LESSON_GUIDES } from './lessonGuides';

function enrichLesson(lesson: FullLesson): FullLesson {
  const guide = LESSON_GUIDES[lesson.id];
  if (!guide || lesson.steps.length === 0) return lesson;

  const steps = lesson.steps.map((step, idx) => {
    const isFirst = idx === 0;
    const isLast = idx === lesson.steps.length - 1;
    return {
      ...step,
      stepKind:
        step.stepKind ??
        (isFirst ? 'concept' : isLast ? 'best-practice' : 'process'),
      definition: step.definition ?? (isFirst ? guide.definition : undefined),
      processSteps:
        step.processSteps ?? (isFirst ? guide.processSteps : undefined),
      watchOut: step.watchOut ?? (isFirst ? guide.watchOut : undefined),
      tradeoffs: step.tradeoffs ?? (isLast ? guide.tradeoffs : undefined),
      bestPractices:
        step.bestPractices ?? (isLast ? guide.bestPractices : undefined),
    };
  });

  return { ...lesson, steps };
}

const RAW_LESSONS_MAP: Record<string, FullLesson> = {
  // Module 01: DE Foundations & Modeling
  'm01-l1': m01OltpVsOlap,
  'm01-l2': m01StarSchemaScd,
  'm01-l3': m01RowVsColumnar,
  'm01-l4': m01WarehouseLakeLakehouse,
  // Module 02: Apache Spark Internals
  'm02-l1': m02DriverExecutorsDag,
  'm02-l2': m02LazyEvaluationNarrowWide,
  'm02-l3': m02ShuffleSkewAqe,
  'm02-l4': m02CatalystOptimizerTungsten,
  'm02-l5': m02PhotonVectorizedExecution,
  // Module 03: Delta Lake & Storage
  'm03-l1': m03CloudObjectStorage,
  'm03-l2': m03DeltaLogAcid,
  'm03-l3': m03TimeTravelVacuum,
  'm03-l4': m03DeletionVectorsUniform,
  // Module 04: Ingestion & Streaming
  'm04-l1': m04BatchMicroBatchTrigger,
  'm04-l2': m04AutoLoaderStreaming,
  'm04-l3': m04WatermarksLateData,
  'm04-l4': m04KafkaCdcApplyChanges,
  // Module 05: Medallion & Transformations
  'm05-l1': m05MedallionArchitecture,
  'm05-l2': m05IncrementalMerge,
  'm05-l3': m05LakeflowDlt,
  'm05-l4': m05DbtOnDatabricks,
  // Module 06: Performance & Optimization
  'm06-l1': m06FiveSsPerformance,
  'm06-l2': m06ClusteringStrategies,
  'm06-l3': m06JoinStrategies,
  'm06-l4': m06OptimizeCaching,
  // Module 07: Orchestration & DataOps
  'm07-l1': m07LakeflowJobs,
  'm07-l2': m07ComputeSelection,
  'm07-l3': m07DabsCicd,
  'm07-l4': m07QualityQuarantine,
  // Module 08: Governance & Unity Catalog
  'm08-l1': m08UnityCatalog,
  'm08-l2': m08ManagedExternalVolumes,
  'm08-l3': m08RbacRowFiltersMasks,
  'm08-l4': m08LineageSharingFederation,
  // Module 09: Observability & FinOps
  'm09-l1': m09SparkUiPlans,
  'm09-l2': m09LakehouseMonitoringDrift,
  'm09-l3': m09SystemTablesFinops,
  // Module 10: Large-Scale Lakehouse Systems
  'm10-l1': m10PetabyteClickstream,
  'm10-l2': m10FraudFeatureStore,
  'm10-l3': m10EnterpriseDataMesh,
  'm10-l4': m10LakehouseAiVectorSearch,
};

export const FULL_LESSONS_MAP: Record<string, FullLesson> = Object.fromEntries(
  Object.entries(RAW_LESSONS_MAP).map(([id, lesson]) => [id, enrichLesson(lesson)])
);

export const FULL_LESSONS_LIST: FullLesson[] = Object.values(FULL_LESSONS_MAP);
