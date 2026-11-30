export class StudyInputError extends Error {}
export class StudyNotFoundError extends Error {}
export class StudyConflictError extends Error {}
export class StudyGenerationUnavailableError extends Error {}
export class StudyQuestionUnavailableError extends StudyGenerationUnavailableError {}
export class StudyGenerationInputError extends Error {}
export class StudyBookCapacityError extends StudyGenerationInputError {}
export class StudyGenerationSetupError extends Error {}
export class StudyGenerationQuotaError extends Error { retryAfterSeconds?: number }
export class StudyGenerationBusyError extends StudyGenerationUnavailableError { retryAfterSeconds?: number }
