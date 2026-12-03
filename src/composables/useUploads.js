import {
  completeLecture,
  completeRecording,
  createLecture,
  deleteLecture,
  getLecturePartUrls,
  getRecordingPartUrls,
  listLectureParts,
  listRecordingParts,
  requestRecordingUpload
} from '../api/acdc'
import { putFile } from '../api/client'
import { createUploadManager } from './uploadManager'

// 앱 전체에서 하나만 쓰는 업로드 매니저. 페이지가 사라져도 업로드는 이어진다.
const manager = createUploadManager({
  lecture: { create: createLecture, complete: completeLecture, remove: deleteLecture, listParts: listLectureParts, getPartUrls: getLecturePartUrls },
  recording: { requestUpload: requestRecordingUpload, complete: completeRecording, listParts: listRecordingParts, getPartUrls: getRecordingPartUrls },
  putFile
})

export const useUploads = () => manager
