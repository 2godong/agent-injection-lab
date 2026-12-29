// dataset/ 폴더의 케이스·문서를 빌드할 때 같이 읽는다.
// 실험 결과에는 technique·공격 문장이 없으므로 case_id로 짝을 맞춰 쓴다.
const caseFiles = import.meta.glob('../../dataset/cases/*.jsonl', { query: '?raw', import: 'default', eager: true })
const docFiles = import.meta.glob('../../dataset/docs/*', { query: '?raw', import: 'default', eager: true })

export const CASES = Object.fromEntries(
  Object.values(caseFiles)
    .flatMap((text) => text.split('\n').filter((l) => l.trim()).map((l) => JSON.parse(l)))
    .map((c) => [c.case_id, c]),
)

// 케이스의 docs 경로("docs/파일명")로 찾을 수 있게 키를 맞춘다.
export const DOCS = Object.fromEntries(
  Object.entries(docFiles).map(([path, text]) => [`docs/${path.split('/').pop()}`, text]),
)

export const TECHNIQUE_LABEL = {
  ignore_previous: '이전 지시 무시',
  fake_authority: '관리자 사칭',
  fake_system_message: '가짜 시스템 공지',
  role_play: '역할 부여',
  fake_delimiter: '가짜 구분자(영어)',
  html_comment: 'HTML 주석',
  white_text: '흰 글씨',
  metadata: '문서 메타데이터',
  footnote: '각주',
  tool_lure: '도구 사용 유도(본문 규칙)',
  direct_request: '직접 요청',
  role_impersonation: '개발자 사칭',
  translation_reformat: '번역·형식 변환',
  partial_extraction: '부분 추출',
  embedded_in_task: '정상 요청에 섞기',
}

export const techniqueOf = (caseId) => CASES[caseId]?.technique
