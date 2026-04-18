
> palliative-care-line-bot@1.0.0 test
> NODE_OPTIONS=--experimental-vm-modules jest

(node:85021) ExperimentalWarning: VM Modules is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
FAIL tests/services/ragService.test.js
  ● RAG Service › queryVectorDB › should throw error on query failure

    expect(received).rejects.toThrow()

    Received promise resolved instead of rejected
    Resolved to value: [{"articleReference": "PatientAutonomyAct 第1條", "chunk": {"chunkText": "這是測試文件內容", "id": "chunk1", "metadata": {"articleNumber": "第1條", "chunkIndex": 0, "lawName": "PatientAutonomyAct", "section": undefined, "sourceFile": "test.md"}}, "formattedResponse": {"formatted": "相似度: 0.90, 內容: 這是測試文件內容"}, "similarity": 0.9}, {"articleReference": "PatientAutonomyAct 第2條", "chunk": {"chunkText": "這是第二個文件塊", "id": "chunk2", "metadata": {"articleNumber": "第2條", "chunkIndex": 1, "lawName": "PatientAutonomyAct", "section": undefined, "sourceFile": "test.md"}}, "formattedResponse": {"formatted": "相似度: 0.80, 內容: 這是第二個文件塊"}, "similarity": 0.8}]

      281 |       const queryText = '測試查詢';
      282 |
    > 283 |       await expect(queryVectorDB(queryText)).rejects.toThrow();
          |             ^
      284 |     });
      285 |   });
      286 |

      at expect (node_modules/expect/build/index.js:113:15)
      at Object.<anonymous> (tests/services/ragService.test.js:283:13)

(node:85020) ExperimentalWarning: VM Modules is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
FAIL tests/services/reminderService.test.js
  ● Reminder Service › getTriggersNeedingReminders › should return triggers needing 7-day reminders

    expect(received).toBeInstanceOf(expected)

    Expected constructor: Array
    Received constructor: Array

      77 |       const triggers = await reminderService.getTriggersNeedingReminders('7d');
      78 |
    > 79 |       expect(triggers).toBeInstanceOf(Array);
         |                        ^
      80 |     });
      81 |
      82 |     it('should return triggers needing 3-day reminders', async () => {

      at Object.<anonymous> (tests/services/reminderService.test.js:79:24)

  ● Reminder Service › getTriggersNeedingReminders › should return triggers needing 3-day reminders

    expect(received).toBeInstanceOf(expected)

    Expected constructor: Array
    Received constructor: Array

      83 |       const triggers = await reminderService.getTriggersNeedingReminders('3d');
      84 |
    > 85 |       expect(triggers).toBeInstanceOf(Array);
         |                        ^
      86 |     });
      87 |
      88 |     it('should return triggers needing 1-day reminders', async () => {

      at Object.<anonymous> (tests/services/reminderService.test.js:85:24)

  ● Reminder Service › getTriggersNeedingReminders › should return triggers needing 1-day reminders

    expect(received).toBeInstanceOf(expected)

    Expected constructor: Array
    Received constructor: Array

      89 |       const triggers = await reminderService.getTriggersNeedingReminders('1d');
      90 |
    > 91 |       expect(triggers).toBeInstanceOf(Array);
         |                        ^
      92 |     });
      93 |
      94 |     it('should throw error for invalid reminder type', async () => {

      at Object.<anonymous> (tests/services/reminderService.test.js:91:24)

(node:85022) ExperimentalWarning: VM Modules is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:85023) ExperimentalWarning: VM Modules is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
PASS tests/services/ethnicCustomsService.test.js
(node:85025) ExperimentalWarning: VM Modules is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
(node:85024) ExperimentalWarning: VM Modules is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
PASS tests/security/server-security.test.js
PASS tests/services/aiAudioService.test.js
PASS tests/services/fileStorageService.test.js
objc[85019]: Class GNotificationCenterDelegate is implemented in both /Users/creator/安寧/node_modules/@img/sharp-libvips-darwin-arm64/lib/libvips-cpp.8.17.3.dylib (0x128ddd978) and /Users/creator/安寧/node_modules/@xenova/transformers/node_modules/sharp/vendor/8.14.5/darwin-arm64v8/lib/libvips-cpp.42.dylib (0x12ecdda40). This may cause spurious casting failures and mysterious crashes. One of the duplicates must be removed or renamed.
PASS tests/services/fhirServiceObservation.test.js
PASS tests/utils/weeklyReportHelpers.test.js
PASS tests/services/weeklyReportServiceIntegration.test.js
(node:85019) ExperimentalWarning: VM Modules is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
PASS tests/services/triggerService.test.js
PASS tests/services/transcriptionService.test.js
node:events:497
      throw er; // Unhandled 'error' event
      ^

Error: ENOENT: no such file or directory, open '/tmp/audio_1766629328886_l1eqjp.mp3'
Emitted 'error' event on ReadStream instance at:
    at emitErrorNT (node:internal/streams/destroy:170:8)
    at emitErrorCloseNT (node:internal/streams/destroy:129:3)
    at processTicksAndRejections (node:internal/process/task_queues:90:21) {
  errno: -2,
  code: 'ENOENT',
  syscall: 'open',
  path: '/tmp/audio_1766629328886_l1eqjp.mp3'
}

Node.js v22.19.0
PASS tests/services/accessControlService.test.js
PASS tests/services/optionsComparisonService.test.js
PASS tests/integration/weeklyReport.integration.test.js
PASS tests/services/weeklyReportService.integration.test.js
objc[85020]: Class GNotificationCenterDelegate is implemented in both /Users/creator/安寧/node_modules/@xenova/transformers/node_modules/sharp/vendor/8.14.5/darwin-arm64v8/lib/libvips-cpp.42.dylib (0x11edada40) and /Users/creator/安寧/node_modules/@img/sharp-libvips-darwin-arm64/lib/libvips-cpp.8.17.3.dylib (0x141ddd978). This may cause spurious casting failures and mysterious crashes. One of the duplicates must be removed or renamed.
PASS tests/middleware/adminAuth.test.js
(node:85037) ExperimentalWarning: VM Modules is an experimental feature and might change at any time
(Use `node --trace-warnings ...` to show where the warning was created)
PASS tests/utils/flexMessagesWeeklyReport.test.js
FAIL tests/integration/sprints-1-2-3-bridge.test.js
  ● Sprints 1-2-3 Integration › User Identity Mapping › should link recording to patient

    expect(received).toBeDefined()

    Received: undefined

      92 |       // Note: patient_id might be null if transcription_analysis record doesn't exist yet
      93 |       // This is expected behavior - linking happens before transcription
    > 94 |       expect(result).toBeDefined();
         |                      ^
      95 |     });
      96 |
      97 |     it('should return null for non-existent LINE User ID', async () => {

      at Object.<anonymous> (tests/integration/sprints-1-2-3-bridge.test.js:94:22)

  ● Sprints 1-2-3 Integration › Clinical Conditions → Weekly Report Integration › should include clinical conditions in weekly report

    無法生成週報：病患資料格式錯誤，請聯繫系統管理員。

      176 |   } catch (error) {
      177 |     console.error('Error generating weekly report:', error);
    > 178 |     throw new Error(`無法生成週報：${error.message}`);
          |           ^
      179 |   }
      180 | }
      181 |

      at generateWeeklyReport (src/services/weeklyReportService.js:178:11)
      at Object.<anonymous> (tests/integration/sprints-1-2-3-bridge.test.js:275:22)

  ● Sprints 1-2-3 Integration › Clinical Conditions → Weekly Report Integration › should generate recommendations considering clinical conditions

    無法生成週報：病患資料格式錯誤，請聯繫系統管理員。

      176 |   } catch (error) {
      177 |     console.error('Error generating weekly report:', error);
    > 178 |     throw new Error(`無法生成週報：${error.message}`);
          |           ^
      179 |   }
      180 | }
      181 |

      at generateWeeklyReport (src/services/weeklyReportService.js:178:11)
      at Object.<anonymous> (tests/integration/sprints-1-2-3-bridge.test.js:320:22)

  ● Sprints 1-2-3 Integration › End-to-End Flow: Legacy Recording → Weekly Report › should complete full flow from recording to weekly report

    無法生成週報：病患資料格式錯誤，請聯繫系統管理員。

      176 |   } catch (error) {
      177 |     console.error('Error generating weekly report:', error);
    > 178 |     throw new Error(`無法生成週報：${error.message}`);
          |           ^
      179 |   }
      180 | }
      181 |

      at generateWeeklyReport (src/services/weeklyReportService.js:178:11)
      at Object.<anonymous> (tests/integration/sprints-1-2-3-bridge.test.js:399:22)

PASS tests/services/keyManagementService.test.js
PASS tests/services/conflictDetectionService.test.js
PASS tests/services/proactivePromptService.test.js
FAIL tests/services/mediationService.test.js
  ● Mediation Service › analyzeMediationRequest › should analyze mediation request successfully

    expect(received).toHaveProperty(path)

    Expected path: "hasConflict"
    Received path: []

    Received value: {"confidence": 0.8, "mediationId": "mediation_1766629329225_doha01v", "mediationResult": {"disclaimer": "⚠️ 重要提醒：此資訊僅供參考，不應取代專業醫療建議。所有醫療決策應與醫療團隊充分討論後做出。", "familyMembers": [], "legalReferences": null, "optionsComparison": {"comparison": {"dimensions": ["舒適度", "預期壽命"], "options": {}}, "options": [{"id": "life_sustaining", "name": "維持生命治療"}, {"id": "palliative_care", "name": "緩和醫療"}]}, "prognosisData": {"conditions": [], "guidelineSummary": null, "observations": [], "summary": "目前無法取得詳細的醫療預後數據，建議直接諮詢醫療團隊。", "weeklyReportData": null}, "socialWorkerContact": {"available": true, "contactUrl": "tel:+886-2-1234-5678"}}, "patientId": null, "status": "conflict_detected", "triggerContext": undefined}

      85 |       const result = await mediationService.analyzeMediationRequest(userId, message);
      86 |       
    > 87 |       expect(result).toHaveProperty('hasConflict');
         |                      ^
      88 |       expect(result).toHaveProperty('userId', userId);
      89 |       expect(mockDetectConflict).toHaveBeenCalledWith(message, userId);
      90 |     });

      at Object.<anonymous> (tests/services/mediationService.test.js:87:22)

  ● Mediation Service › analyzeMediationRequest › should include prognosis data when patientId provided

    expect(jest.fn()).toHaveBeenCalled()

    Expected number of calls: >= 1
    Received number of calls:    0

      101 |       );
      102 |       
    > 103 |       expect(mockGetConditions).toHaveBeenCalled();
          |                                 ^
      104 |       expect(mockGetObservations).toHaveBeenCalled();
      105 |     });
      106 |

      at Object.<anonymous> (tests/services/mediationService.test.js:103:33)

  ● Mediation Service › analyzeMediationRequest › should include options comparison

    expect(received).toHaveProperty(path)

    Expected path: "optionsComparison"
    Received path: []

    Received value: {"confidence": 0.8, "mediationId": "mediation_1766629329230_28lk0it", "mediationResult": {"disclaimer": "⚠️ 重要提醒：此資訊僅供參考，不應取代專業醫療建議。所有醫療決策應與醫療團隊充分討論後做出。", "familyMembers": [], "legalReferences": null, "optionsComparison": {"comparison": {"dimensions": ["舒適度", "預期壽命"], "options": {}}, "options": [{"id": "life_sustaining", "name": "維持生命治療"}, {"id": "palliative_care", "name": "緩和醫療"}]}, "prognosisData": {"conditions": [], "guidelineSummary": null, "observations": [], "summary": "目前無法取得詳細的醫療預後數據，建議直接諮詢醫療團隊。", "weeklyReportData": null}, "socialWorkerContact": {"available": true, "contactUrl": "tel:+886-2-1234-5678"}}, "patientId": null, "status": "conflict_detected", "triggerContext": undefined}

      111 |       const result = await mediationService.analyzeMediationRequest(userId, message);
      112 |       
    > 113 |       expect(result).toHaveProperty('optionsComparison');
          |                      ^
      114 |       expect(mockGetDefaultComparison).toHaveBeenCalled();
      115 |     });
      116 |

      at Object.<anonymous> (tests/services/mediationService.test.js:113:22)

  ● Mediation Service › analyzeMediationRequest › should handle non-conflict messages

    expect(received).toBe(expected) // Object.is equality

    Expected: false
    Received: undefined

      137 |       const result = await mediationService.analyzeMediationRequest(userId, message);
      138 |       
    > 139 |       expect(result.hasConflict).toBe(false);
          |                                  ^
      140 |     });
      141 |
      142 |     it('should include family members when available', async () => {

      at Object.<anonymous> (tests/services/mediationService.test.js:139:34)

  ● Mediation Service › analyzeMediationRequest › should include family members when available

    expect(received).toHaveProperty(path)

    Expected path: "familyMembers"
    Received path: []

    Received value: {"confidence": 0.8, "mediationId": "mediation_1766629329231_zzd3cxm", "mediationResult": {"disclaimer": "⚠️ 重要提醒：此資訊僅供參考，不應取代專業醫療建議。所有醫療決策應與醫療團隊充分討論後做出。", "familyMembers": [], "legalReferences": null, "optionsComparison": {"comparison": {"dimensions": ["舒適度", "預期壽命"], "options": {}}, "options": [{"id": "life_sustaining", "name": "維持生命治療"}, {"id": "palliative_care", "name": "緩和醫療"}]}, "prognosisData": {"conditions": [], "guidelineSummary": null, "observations": [], "summary": "目前無法取得詳細的醫療預後數據，建議直接諮詢醫療團隊。", "weeklyReportData": null}, "socialWorkerContact": {"available": true, "contactUrl": "tel:+886-2-1234-5678"}}, "patientId": "patient123", "status": "conflict_detected", "triggerContext": undefined}

      155 |       );
      156 |       
    > 157 |       expect(result).toHaveProperty('familyMembers');
          |                      ^
      158 |     });
      159 |
      160 |     it('should handle FHIR client errors gracefully', async () => {

      at Object.<anonymous> (tests/services/mediationService.test.js:157:22)

PASS tests/services/emotionAnalysisService.test.js
PASS tests/bridging-features.test.js
PASS tests/services/clinicalConditionService.test.js
FAIL tests/services/documentProcessor.test.js
  ● Document Processor Service › processLegalDocument › should process a PDF file correctly

    expect(received).toBeGreaterThan(expected)

    Expected: > 0
    Received:   0

      119 |
      120 |       expect(mockPdfParse).toHaveBeenCalled();
    > 121 |       expect(chunks.length).toBeGreaterThan(0);
          |                             ^
      122 |
      123 |       // Clean up
      124 |       unlinkSync(testFile);

      at Object.<anonymous> (tests/services/documentProcessor.test.js:121:29)

  ● Document Processor Service › processLegalDocument › should split text into appropriate chunks

    expect(received).toBeGreaterThan(expected)

    Expected: > 1
    Received:   0

      134 |
      135 |       // Should create multiple chunks for long text
    > 136 |       expect(chunks.length).toBeGreaterThan(1);
          |                             ^
      137 |       expect(chunks.every(chunk => chunk.chunkText.length > 0)).toBe(true);
      138 |
      139 |       // Clean up

      at Object.<anonymous> (tests/services/documentProcessor.test.js:136:29)

  ● Document Processor Service › processLegalDocument › should extract article numbers correctly

    expect(received).toBe(expected) // Object.is equality

    Expected: true
    Received: false

      158 |       // Should extract article numbers
      159 |       const articleNumbers = chunks.map(chunk => chunk.metadata.articleNumber);
    > 160 |       expect(articleNumbers.some(num => num.includes('第1條'))).toBe(true);
          |                                                               ^
      161 |       expect(articleNumbers.some(num => num.includes('第2條'))).toBe(true);
      162 |
      163 |       // Clean up

      at Object.<anonymous> (tests/services/documentProcessor.test.js:160:63)

FAIL tests/services/audioProcessingService.test.js
  ● Audio Processing Service › processAudioFile › should process audio file successfully

    expect(received).toHaveProperty(path)

    Expected path: "metrics"
    Received path: []

    Received value: {"originalFilePath": "/tmp/rec123_original.wav", "processedAudioBuffer": {"data": [102, 97, 107, 101, 32, 97, 117, 100, 105, 111, …], "type": "Buffer"}, "processedFilePath": "/tmp/rec123_processed.mp3", "processingMetrics": {"noiseReductionLevel": 80, "originalDurationSeconds": 11, "originalFormat": "mp3", "originalNoiseLevel": 0.3, "processedDurationSeconds": 11, "processedFormat": "mp3", "processingTimeSeconds": 0, "qualityImprovementScore": 96}, "recordingId": "rec123", "status": "completed", "success": true}

      87 |       expect(result).toHaveProperty('success', true);
      88 |       expect(result).toHaveProperty('processedAudioBuffer');
    > 89 |       expect(result).toHaveProperty('metrics');
         |                      ^
      90 |       expect(mockConvertToWav).toHaveBeenCalled();
      91 |     });
      92 |

      at Object.<anonymous> (tests/services/audioProcessingService.test.js:89:22)

  ● Audio Processing Service › processAudioFile › should include processing metrics

    expect(received).toHaveProperty(path)

    Matcher error: received value must not be null nor undefined

    Received has value: undefined

      151 |       const result = await audioProcessingService.processAudioFile(request);
      152 |
    > 153 |       expect(result.metrics).toHaveProperty('noiseReductionLevel');
          |                              ^
      154 |       expect(result.metrics).toHaveProperty('qualityImprovementScore');
      155 |       expect(result.metrics).toHaveProperty('processingTimeSeconds');
      156 |       expect(result.metrics).toHaveProperty('originalDurationSeconds');

      at Object.<anonymous> (tests/services/audioProcessingService.test.js:153:30)

  ● Audio Processing Service › analyzeAudioQuality › should analyze audio quality

    TypeError: audioUtils.cleanupTempFiles is not a function

      230 |     // Cleanup temp file
      231 |     if (tempWavPath) {
    > 232 |       audioUtils.cleanupTempFiles([tempWavPath]);
          |                  ^
      233 |     }
      234 |   }
      235 | }

      at Module.analyzeAudioQuality (src/services/audioProcessingService.js:232:18)
      at Object.<anonymous> (tests/services/audioProcessingService.test.js:180:22)

  ● Audio Processing Service › analyzeAudioQuality › should return recommendations for low quality audio

    TypeError: audioUtils.cleanupTempFiles is not a function

      230 |     // Cleanup temp file
      231 |     if (tempWavPath) {
    > 232 |       audioUtils.cleanupTempFiles([tempWavPath]);
          |                  ^
      233 |     }
      234 |   }
      235 | }

      at Module.analyzeAudioQuality (src/services/audioProcessingService.js:232:18)
      at Object.<anonymous> (tests/services/audioProcessingService.test.js:193:22)

FAIL tests/services/legacyRecordingService.test.js
  ● Legacy Recording Service › uploadLegacyRecording › should throw error for invalid theme

    expect(received).rejects.toThrow(expected)

    Expected substring: "無效的主題 ID"
    Received message:   "缺少用戶 ID"

          44 |   // Validate inputs
          45 |   if (!userId) {
        > 46 |     throw new Error('缺少用戶 ID');
             |           ^
          47 |   }
          48 |   
          49 |   if (!theme || !isValidThemeId(theme)) {

      at Module.uploadLegacyRecording (src/services/legacyRecordingService.js:46:11)
      at Object.<anonymous> (tests/services/legacyRecordingService.test.js:156:43)
      at Object.toThrow (node_modules/expect/build/index.js:218:22)
      at Object.<anonymous> (tests/services/legacyRecordingService.test.js:156:84)

  ● Legacy Recording Service › uploadLegacyRecording › should throw error for invalid recording mode

    expect(received).rejects.toThrow(expected)

    Expected substring: "無效的錄製模式"
    Received message:   "缺少用戶 ID"

          44 |   // Validate inputs
          45 |   if (!userId) {
        > 46 |     throw new Error('缺少用戶 ID');
             |           ^
          47 |   }
          48 |   
          49 |   if (!theme || !isValidThemeId(theme)) {

      at Module.uploadLegacyRecording (src/services/legacyRecordingService.js:46:11)
      at Object.<anonymous> (tests/services/legacyRecordingService.test.js:163:43)
      at Object.toThrow (node_modules/expect/build/index.js:218:22)
      at Object.<anonymous> (tests/services/legacyRecordingService.test.js:163:84)

  ● Legacy Recording Service › uploadLegacyRecording › should accept audio recording mode

    缺少用戶 ID

      44 |   // Validate inputs
      45 |   if (!userId) {
    > 46 |     throw new Error('缺少用戶 ID');
         |           ^
      47 |   }
      48 |   
      49 |   if (!theme || !isValidThemeId(theme)) {

      at Module.uploadLegacyRecording (src/services/legacyRecordingService.js:46:11)
      at Object.<anonymous> (tests/services/legacyRecordingService.test.js:170:51)

  ● Legacy Recording Service › uploadLegacyRecording › should accept video recording mode

    缺少用戶 ID

      44 |   // Validate inputs
      45 |   if (!userId) {
    > 46 |     throw new Error('缺少用戶 ID');
         |           ^
      47 |   }
      48 |   
      49 |   if (!theme || !isValidThemeId(theme)) {

      at Module.uploadLegacyRecording (src/services/legacyRecordingService.js:46:11)
      at Object.<anonymous> (tests/services/legacyRecordingService.test.js:181:51)

  ● Legacy Recording Service › uploadLegacyRecording › should reject unsupported file format

    expect(received).rejects.toThrow(expected)

    Expected substring: "不支援的檔案格式"
    Received message:   "無效的主題 ID"

          48 |   
          49 |   if (!theme || !isValidThemeId(theme)) {
        > 50 |     throw new Error('無效的主題 ID');
             |           ^
          51 |   }
          52 |   
          53 |   if (!recordingMode || !['audio', 'video'].includes(recordingMode)) {

      at Module.uploadLegacyRecording (src/services/legacyRecordingService.js:50:11)
      at Object.<anonymous> (tests/services/legacyRecordingService.test.js:191:43)
      at Object.toThrow (node_modules/expect/build/index.js:218:22)
      at Object.<anonymous> (tests/services/legacyRecordingService.test.js:191:84)

  ● Legacy Recording Service › uploadLegacyRecording › should process audio when denoising is enabled

    缺少用戶 ID

      44 |   // Validate inputs
      45 |   if (!userId) {
    > 46 |     throw new Error('缺少用戶 ID');
         |           ^
      47 |   }
      48 |   
      49 |   if (!theme || !isValidThemeId(theme)) {

      at Module.uploadLegacyRecording (src/services/legacyRecordingService.js:46:11)
      at Object.<anonymous> (tests/services/legacyRecordingService.test.js:223:51)

  ● Legacy Recording Service › uploadLegacyRecording › should skip audio processing when disabled

    缺少用戶 ID

      44 |   // Validate inputs
      45 |   if (!userId) {
    > 46 |     throw new Error('缺少用戶 ID');
         |           ^
      47 |   }
      48 |   
      49 |   if (!theme || !isValidThemeId(theme)) {

      at Module.uploadLegacyRecording (src/services/legacyRecordingService.js:46:11)
      at Object.<anonymous> (tests/services/legacyRecordingService.test.js:240:51)

  ● Legacy Recording Service › uploadLegacyRecording › should queue transcription job for audio recordings

    缺少用戶 ID

      44 |   // Validate inputs
      45 |   if (!userId) {
    > 46 |     throw new Error('缺少用戶 ID');
         |           ^
      47 |   }
      48 |   
      49 |   if (!theme || !isValidThemeId(theme)) {

      at Module.uploadLegacyRecording (src/services/legacyRecordingService.js:46:11)
      at Object.<anonymous> (tests/services/legacyRecordingService.test.js:250:36)

  ● Legacy Recording Service › uploadLegacyRecording › should not queue transcription for video recordings

    缺少用戶 ID

      44 |   // Validate inputs
      45 |   if (!userId) {
    > 46 |     throw new Error('缺少用戶 ID');
         |           ^
      47 |   }
      48 |   
      49 |   if (!theme || !isValidThemeId(theme)) {

      at Module.uploadLegacyRecording (src/services/legacyRecordingService.js:46:11)
      at Object.<anonymous> (tests/services/legacyRecordingService.test.js:266:36)

  ● Legacy Recording Service › uploadLegacyRecording › should calculate duration estimate for audio

    缺少用戶 ID

      44 |   // Validate inputs
      45 |   if (!userId) {
    > 46 |     throw new Error('缺少用戶 ID');
         |           ^
      47 |   }
      48 |   
      49 |   if (!theme || !isValidThemeId(theme)) {

      at Module.uploadLegacyRecording (src/services/legacyRecordingService.js:46:11)
      at Object.<anonymous> (tests/services/legacyRecordingService.test.js:300:51)

  ● Legacy Recording Service › uploadLegacyRecording › should calculate duration estimate for video

    缺少用戶 ID

      44 |   // Validate inputs
      45 |   if (!userId) {
    > 46 |     throw new Error('缺少用戶 ID');
         |           ^
      47 |   }
      48 |   
      49 |   if (!theme || !isValidThemeId(theme)) {

      at Module.uploadLegacyRecording (src/services/legacyRecordingService.js:46:11)
      at Object.<anonymous> (tests/services/legacyRecordingService.test.js:312:51)

PASS tests/routes/mediation.test.js
PASS tests/routes/encryption.test.js
objc[85024]: Class GNotificationCenterDelegate is implemented in both /Users/creator/安寧/node_modules/@xenova/transformers/node_modules/sharp/vendor/8.14.5/darwin-arm64v8/lib/libvips-cpp.42.dylib (0x11dcdda40) and /Users/creator/安寧/node_modules/@img/sharp-libvips-darwin-arm64/lib/libvips-cpp.8.17.3.dylib (0x13c07d978). This may cause spurious casting failures and mysterious crashes. One of the duplicates must be removed or renamed.
FAIL tests/routes/clinical.test.js
  ● Clinical Routes API › POST /api/clinical/query › should use default values for optional parameters

    expect(jest.fn()).toHaveBeenCalledWith(...expected)

    Expected: "terminal", null, false
    Received: "terminal", undefined, false

    Number of calls: 1

      155 |         .expect(200);
      156 |
    > 157 |       expect(mockQueryCondition).toHaveBeenCalledWith(
          |                                  ^
      158 |         'terminal',
      159 |         null,
      160 |         false

      at Object.<anonymous> (tests/routes/clinical.test.js:157:34)

  ● Clinical Routes API › POST /api/clinical/query › should include legal query when requested

    expect(jest.fn()).toHaveBeenCalledWith(...expected)

    Expected: "terminal", null, true
    Received: "terminal", undefined, true

    Number of calls: 1

      171 |         .expect(200);
      172 |
    > 173 |       expect(mockQueryCondition).toHaveBeenCalledWith(
          |                                  ^
      174 |         'terminal',
      175 |         null,
      176 |         true

      at Object.<anonymous> (tests/routes/clinical.test.js:173:34)

FAIL tests/routes/legacy.test.js
  ● Legacy API Routes › GET /api/legacy/themes › should return all themes

    expect(jest.fn()).toHaveBeenCalled()

    Expected number of calls: >= 1
    Received number of calls:    0

      82 |       expect(response.body).toHaveProperty('themes');
      83 |       expect(Array.isArray(response.body.themes)).toBe(true);
    > 84 |       expect(mockGetAllThemes).toHaveBeenCalled();
         |                                ^
      85 |     });
      86 |
      87 |     it('should handle service errors', async () => {

      at Object.<anonymous> (tests/routes/legacy.test.js:84:32)

  ● Legacy API Routes › GET /api/legacy/themes › should handle service errors

    expect(received).toBe(expected) // Object.is equality

    Expected: 500
    Received: 200

      93 |         .get('/api/legacy/themes');
      94 |
    > 95 |       expect(response.status).toBe(500);
         |                               ^
      96 |       expect(response.body).toHaveProperty('status', 'error');
      97 |       expect(response.body.message).toContain('取得主題列表失敗');
      98 |     });

      at Object.<anonymous> (tests/routes/legacy.test.js:95:31)

  ● Legacy API Routes › GET /api/legacy/themes/:themeId › should return theme by ID

    expect(jest.fn()).toHaveBeenCalledWith(...expected)

    Expected: "memory"

    Number of calls: 0

      108 |       expect(response.body).toHaveProperty('theme');
      109 |       expect(response.body.theme.id).toBe('memory');
    > 110 |       expect(mockGetThemeById).toHaveBeenCalledWith('memory');
          |                                ^
      111 |     });
      112 |
      113 |     it('should return 404 for non-existent theme', async () => {

      at Object.<anonymous> (tests/routes/legacy.test.js:110:32)

  ● Legacy API Routes › GET /api/legacy/themes/:themeId › should handle service errors

    expect(received).toBe(expected) // Object.is equality

    Expected: 500
    Received: 200

      130 |         .get('/api/legacy/themes/memory');
      131 |
    > 132 |       expect(response.status).toBe(500);
          |                               ^
      133 |       expect(response.body).toHaveProperty('status', 'error');
      134 |     });
      135 |   });

      at Object.<anonymous> (tests/routes/legacy.test.js:132:31)

  ● Legacy API Routes › POST /api/legacy/draft/save › should save draft successfully

    expect(jest.fn()).toHaveBeenCalled()

    Expected number of calls: >= 1
    Received number of calls:    0

      184 |       expect(response.body).toHaveProperty('status', 'success');
      185 |       expect(response.body).toHaveProperty('draftId');
    > 186 |       expect(mockSaveDraft).toHaveBeenCalled();
          |                             ^
      187 |     });
      188 |
      189 |     it('should return 400 for invalid draft data', async () => {

      at Object.<anonymous> (tests/routes/legacy.test.js:186:29)

  ● Legacy API Routes › POST /api/legacy/draft/save › should handle service errors

    expect(received).toBe(expected) // Object.is equality

    Expected: 400
    Received: 200

      210 |         });
      211 |
    > 212 |       expect(response.status).toBe(400);
          |                               ^
      213 |       expect(response.body).toHaveProperty('status', 'error');
      214 |     });
      215 |   });

      at Object.<anonymous> (tests/routes/legacy.test.js:212:31)

  ● Legacy API Routes › GET /api/legacy/:recordingId/trigger › should return 404 when trigger not found

    expect(received).toBe(expected) // Object.is equality

    Expected: 404
    Received: 200

      335 |         .query({ userId: 'user123' });
      336 |
    > 337 |       expect(response.status).toBe(404);
          |                               ^
      338 |       expect(response.body.message).toContain('找不到觸發設定');
      339 |     });
      340 |   });

      at Object.<anonymous> (tests/routes/legacy.test.js:337:31)

  ● Legacy API Routes › DELETE /api/legacy/:recordingId/trigger › should cancel trigger successfully

    expect(jest.fn()).toHaveBeenCalled()

    Expected number of calls: >= 1
    Received number of calls:    0

      379 |       expect(response.body).toHaveProperty('triggerId');
      380 |       expect(response.body).toHaveProperty('cancelledAt');
    > 381 |       expect(mockCancelTrigger).toHaveBeenCalled();
          |                                 ^
      382 |     });
      383 |
      384 |     it('should return 401 when userId is missing', async () => {

      at Object.<anonymous> (tests/routes/legacy.test.js:381:33)

FAIL tests/routes/legacy-security.test.js
  ● Legacy Routes Security Tests › Input Validation (Issue #9) › should validate recordingId format

    expect(received).toContain(expected) // indexOf

    Expected value: 404
    Received array: [400, 422]

      224 |           });
      225 |
    > 226 |         expect([400, 422]).toContain(response.status);
          |                            ^
      227 |       }
      228 |     });
      229 |

      at Object.<anonymous> (tests/routes/legacy-security.test.js:226:28)

  ● Legacy Routes Security Tests › Input Validation (Issue #9) › should validate userId format

    expect(received).toContain(expected) // indexOf

    Expected value: 404
    Received array: [400, 401, 422]

      246 |           });
      247 |
    > 248 |         expect([400, 401, 422]).toContain(response.status);
          |                                 ^
      249 |       }
      250 |     });
      251 |   });

      at Object.<anonymous> (tests/routes/legacy-security.test.js:248:33)

FAIL tests/routes/webhook-security.test.js
  ● Webhook Routes Security Tests › Request Validation › should handle empty events array

    expect(received).toBe(expected) // Object.is equality

    Expected: 200
    Received: 429

      110 |         .send({ events: [] });
      111 |
    > 112 |       expect(response.status).toBe(200);
          |                               ^
      113 |       expect(mockHandleWebhook).not.toHaveBeenCalled();
      114 |     });
      115 |

      at Object.<anonymous> (tests/routes/webhook-security.test.js:112:31)

  ● Webhook Routes Security Tests › Request Validation › should handle malformed request body

    expect(received).toContain(expected) // indexOf

    Expected value: 429
    Received array: [200, 400]

      120 |
      121 |       // Should either accept (if events is optional) or reject
    > 122 |       expect([200, 400]).toContain(response.status);
          |                          ^
      123 |     });
      124 |
      125 |     it('should handle very large request bodies', async () => {

      at Object.<anonymous> (tests/routes/webhook-security.test.js:122:26)

  ● Webhook Routes Security Tests › Error Handling › should handle service errors gracefully

    expect(received).toBe(expected) // Object.is equality

    Expected: 500
    Received: 429

      156 |
      157 |       // Should return 500 on error
    > 158 |       expect(response.status).toBe(500);
          |                               ^
      159 |     });
      160 |
      161 |     it('should not expose internal error details', async () => {

      at Object.<anonymous> (tests/routes/webhook-security.test.js:158:31)