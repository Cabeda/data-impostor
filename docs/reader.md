# Reading and listening

The library stores progress, bookmarks and recent visits in this browser. Clear history removes progress and keeps bookmarks. Offline copies are separate. Use Save offline on an article, then reopen its URL on the same device. The homepage, third-party images and network voices may need connectivity. Use Remove offline copy to free space. Browser storage eviction can also remove copies.

The reading position tracks a block and the fraction scrolled through it. Listening stores a sentence index and a text prefix to recognize that sentence after an edit. If the sentence changes, the reader falls back to the saved block. Speed is a separate device preference. Opening an article stays silent unless the reader chooses Resume listening.

## Voice choice

Device speech keeps the first listen free of model downloads. [TinyASR](https://github.com/dkaraush/tinyasr) recognizes speech. For a future optional English narrator, [Kokoro JS](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX) can synthesize speech, but its [smallest listed ONNX weights](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/tree/main/onnx) alone are 86 MB.

Before offering a download, compare the same essay, code sample and table with each device's best available voice. Measure cold and warm time to first speech, gaps between sentences, memory, battery use and dropped playback with the screen locked on iOS and Android. Ask listeners which voice they prefer without identifying the engine. A trial should run in a worker, buffer the next sentence and retain device speech for unsupported languages or failed downloads. For frequent listeners on low-end phones, also compare pre-rendered audio with sentence timestamps.

## Verification

Run the static build and preview, then set READER_TEST_URL to the preview origin when running pnpm run test:reader. Use localhost or HTTPS for the offline test. The browser tests simulate speech events. They cannot establish how a voice sounds.

On physical phones, test a long article with headphones, lock the screen, interrupt playback with a call, resume, adjust the font size and switch between reading and listening. Check text selection, VoiceOver or TalkBack navigation, the timer and returning from an offline reload.
