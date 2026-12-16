import { DEFAULT_GRADE } from '../core/state.js';

/** @typedef {'narrative' | 'you' | 'man' | 'heading'} Speaker */
/** @typedef {{ kind: 'line', speaker: Speaker, text: string, isMemory?: boolean, effect?: string, clock?: string, waitMs?: number }} Line */
/** @typedef {{ label: string, status: 'denied' | 'approved', requiresConfirm?: boolean, confirmPrompt?: string, afterDeniedLines?: Line[], afterApprovedLines?: Line[] }} TradeOption */

/** @param {string} text @param {Speaker} speaker @param {Omit<Partial<Line>, 'kind' | 'speaker' | 'text'>} details @returns {Line} */
const line = (text, speaker = 'narrative', details = {}) => ({ kind: 'line', speaker, text, ...details });
const heading = (text, details) => line(text, 'heading', details);
const man = (text) => line(text, 'man');
const memory = (text, details) => line(text, 'narrative', { isMemory: true, ...details });

/** @param {string} label @param {{ spokenText?: string, effect?: 'ring' | 'endCall' | 'lightsOff' | 'advance' }} details */
const choice = (label, details) => ({ kind: 'choice', options: [{ label, ...details }] });
const speak = (text, effect) => choice(text, { spokenText: text, effect });

/** @param {number} exchangeNum @param {string} askedTitle @param {string} askedSummary @param {TradeOption[]} options */
const exchange = (exchangeNum, askedTitle, askedSummary, options) => ({
  kind: 'exchange', exchangeNum, askedTitle, askedSummary, options,
});

const camera = (position, target, orbitDistance, lookStrength, shakeStrength = 0) => ({
  position, target, fov: 32, orbitDistance, lookStrength, shakeStrength,
});

const grade = (overrides) => ({
  ...DEFAULT_GRADE,
  borderColorHex: '#f5efe4',
  ...overrides,
});

const approved = '"Your request has been approved."';
const firstRequest = 'For the last time I played Minecraft with my brother.';
const secondRequest = "For the smell of my grandmother's house...";
const thirdRequest = 'A clear memory of the last time my father carried me to bed when I was little.';
const revisedRequest = 'A blurry memory of the last time my father carried me to bed when I was little.';
const fourthRequest = 'For Christmas Eve when I was six.';
const fifthRequest = 'For the little girl who thought everything would stay the same.';

export const SHOTS = [
  {
    id: 0,
    title: 'Christmas Eve',
    clock: '11:41 PM',
    motif: 'dorm',
    camera: camera([3.35, 2.48, 5.15], [-0.12, 1.26, -0.70], 0.35, 0.3),
    mobileCamera: { position: [3.95, 3.42, 7.85], target: [-0.13, -0.11, -0.65], fov: 71, focus: [0, 1, -0.65] },
    grade: grade({ envWarmth: 0.36, envNight: 0.82, bgColorHex: '#191820', tintColorHex: '#d2d4ee' }),
    steps: [
      line('Christmas Eve. I was twenty-two, alone in my dorm room, with nothing particularly special planned for the night.'),
      line('I had spent most of the morning sleeping, only waking up sometime around noon. By then, Christmas Eve was already halfway gone. My phone was the first thing I reached for, as usual. I ordered something to eat, watched a few videos, replied to some messages, and went through the usual routine of doing absolutely nothing.'),
      line("I figured I might as well stay up for the rest of the night. It was Christmas, after all, and I wasn't particularly tired."),
      line("Outside, I could hear the occasional firecracker going off. Somewhere in the distance, people were probably gathered around their dinner tables, exchanging gifts, laughing, and taking pictures. Meanwhile, I was lying in bed, scrolling through my phone, watching other people's Christmas unfold through their screens."),
    ],
  },
  {
    id: 1,
    title: 'The advertisement',
    clock: '11:44 PM',
    motif: 'ad',
    camera: { ...camera([-1.24, 1.49, 0.86], [-1.59, 0.95, -0.78], 0.10, 0.14), fov: 44 },
    mobileCamera: { position: [-1.23, 1.75, 2.16], target: [-1.24, 0.08, -0.7], fov: 69, focus: [-1.36, 0.59, -0.68] },
    grade: grade({ envWarmth: 0.72, envNight: 0.54, bokehFNumber: 7, bokehFocusDistance: 4.97, bloomAmount: 0.22, bgColorHex: '#2a1f20', borderColorHex: '#f4dfbd' }),
    anchor: { id: 'dial-phone', position: [-1.36, 0.615, -0.68], label: 'Press call', action: 'ring' },
    steps: [
      line('Then, somewhere between a sponsored post and a video I had already seen twice, an advertisement caught my attention.'),
      line('It was accompanied by a picture of an old-fashioned telephone and a short description:'),
      {
        kind: 'adCard',
        headline: '"A little less of now, a little more of then."',
        lines: [
          'Miss something? Someone? A time when everything felt a little easier?',
          "You don't have to settle for missing it.",
          'Trade something from your present for another chance at your past.',
        ],
        phoneNumber: '1-800-012-2400',
      },
      line('A phone number was printed at the bottom.'),
      line('I stared at the advertisement for a while. It sounded ridiculous, almost like one of those scams that promised things that were too good to be true. But there was something about it that made me curious.'),
      line('I copied the number, opened my dial pad, and hesitated.'),
      line('What exactly did I have to lose?'),
      choice('Press call', { effect: 'ring' }),
    ],
  },
  {
    id: 2,
    title: 'The call',
    clock: '11:46 PM',
    motif: 'call',
    camera: { ...camera([-1.20, 1.47, 0.86], [-1.59, 0.94, -0.78], 0.09, 0.12, 0.015), fov: 44 },
    mobileCamera: { position: [-1.21, 1.76, 2.12], target: [-1.24, 0.06, -0.7], fov: 69, focus: [-1.36, 0.59, -0.68] },
    grade: grade({ envWarmth: 0.35, envNight: 0.9, bokehFNumber: 7, bokehFocusDistance: 4.97, tintColorHex: '#c5cce8', vignetteFrom: 0.29, bgColorHex: '#13131c' }),
    steps: [
      line('I pressed the call.'),
      line('The phone rang twice before someone answered.'),
      speak("Hi, I'm looking to return."),
      line('There was a brief pause.'),
      man('"Reason?"'),
      line('I looked around my room. The clothes scattered over my chair, the half-empty food container on my desk.'),
      line("I didn't really know how to explain it. I just knew that lately, everything felt different. Not necessarily terrible, but different in a way I couldn't quite get used to."),
      speak("I'm just not really sure I want all of this anymore."),
      line('The man remained quiet for a moment before responding.'),
      man('"We can only offer exchanges of equal or lesser value."'),
      line('I fell silent.'),
      line("I hadn't thought that far ahead. I wasn't even sure what I wanted back, much less what I was willing to give up for it."),
      line('Before I could say anything, he spoke again.'),
      man('"Would you like to proceed?"'),
      line('I looked at the number still displayed on my screen.'),
      speak('Sure.'),
    ],
  },
  {
    id: 3,
    title: 'First exchange',
    clock: '11:48 PM',
    motif: 'exchange1',
    camera: { ...camera([1.54, 1.62, 1.10], [0.60, 1.25, -1.32], 0.22, 0.22), fov: 37 },
    mobileCamera: { position: [1.03, 1.7, 1.35], target: [0.92, 0.54, -1.42], fov: 60, focus: [0.94, 1.1, -1.42] },
    grade: grade({ envWarmth: 0.63, envNight: 0.48, tintColorHex: '#d0dbaf', bloomThreshold: 0.68, bgColorHex: '#232822' }),
    steps: [
      heading('First exchange'),
      heading(firstRequest),
      line("I hadn't thought about that particular night in a long time. We used to spend hours building things we would eventually abandon, arguing over the smallest things, and promising to finish projects we never actually finished."),
      line('I wondered what it would feel like to have that night back.'),
      exchange(1, 'First exchange', firstRequest, [
        { label: 'My 22nd birthday', status: 'denied' },
        {
          label: 'My 20th birthday',
          status: 'approved',
          afterApprovedLines: [
            man('"Your request has been approved," the man said.'),
            memory('For a moment, I could almost remember the sound of my brother laughing through the headset, the familiar music playing in the background, and the little world we had built together.'),
            line('I smiled.'),
            line('It was strange how something so ordinary could feel so distant.'),
          ],
        },
      ]),
    ],
  },
  {
    id: 4,
    title: 'Second exchange',
    clock: '11:50 PM',
    motif: 'exchange2',
    camera: { ...camera([1.38, 1.50, 0.84], [0.59, 1.20, -1.35], 0.18, 0.18), fov: 38 },
    mobileCamera: { position: [1.02, 1.6, 1.3], target: [0.94, 0.55, -1.42], fov: 59, focus: [0.94, 1.05, -1.42] },
    grade: grade({ envWarmth: 0.83, envNight: 0.35, tintColorHex: '#f2c58d', tintOpacity: 0.2, bloomRadius: 0.58, bgColorHex: '#32251c' }),
    steps: [
      heading('Second exchange'),
      heading(secondRequest),
      line("I remembered the familiar scent that greeted me whenever I visited. I couldn't quite describe it. It was a mixture of old furniture, food cooking in the kitchen, and something that I could only recognize as hers."),
      line('The man interrupted my thoughts.'),
      man('"Which grandma?"'),
      speak("Uh, mom's side."),
      line('There was a short pause as he processed my response.'),
      exchange(2, 'Second exchange', secondRequest, [
        {
          label: 'The last unplanned hangout I spent with all my friends in one place',
          status: 'approved',
          afterApprovedLines: [
            man(approved),
            memory('I thought about that particular hangout. Nobody had planned it. Nobody had to convince anyone to come. Somehow, everyone showed up. We spent the day doing nothing particularly memorable, but all of us were there.'),
            line("I didn't know then that it would become one of the last times our entire group would be together like that."),
          ],
        },
      ]),
    ],
  },
  {
    id: 5,
    title: 'Third exchange',
    clock: '11:52 PM',
    motif: 'exchange3',
    camera: { ...camera([1.43, 1.51, 0.99], [0.59, 1.23, -1.39], 0.17, 0.17, 0.04), fov: 37 },
    mobileCamera: { position: [1.04, 1.63, 1.35], target: [0.94, 0.58, -1.42], fov: 60, focus: [0.94, 1.12, -1.42] },
    grade: grade({ envWarmth: 0.59, envNight: 0.65, bokehFocusDistance: 5.15, bokehFNumber: 4.5, bokehBlurBias: 0.04, bgColorHex: '#261f29' }),
    steps: [
      heading('Third exchange'),
      heading(thirdRequest),
      line('I tried to picture it.'),
      memory("I remembered being sleepy, barely able to keep my eyes open, and feeling someone lift me from wherever I had fallen asleep. I remembered the warmth of being carried, the familiar scent of my father's shirt, and the feeling that I didn't have to worry about anything because someone would always take me to bed.", { effect: 'slipFocus' }),
      line('But the details were slipping.'),
      line('I wanted to remember it clearly. Every little thing.'),
      {
        ...exchange(3, 'Third exchange', thirdRequest, [
          {
            label: 'My old digital camera',
            status: 'denied',
            afterDeniedLines: [
              man('"That isn\'t quite enough," the man replied.'),
              line('I glanced at the old camera sitting inside my desk drawer. It had been with me through so many years, filled with photographs I rarely looked at anymore.'),
              line("I wasn't ready to give up on the memory, though."),
              line('I tried again.'),
            ],
          },
        ]),
        advanceOnDenied: true,
      },
      heading(revisedRequest, { effect: 'settleBlurry', clock: '11:53 PM' }),
      exchange(3, 'Third exchange', revisedRequest, [
        {
          label: 'My old digital camera and my 2026 summer',
          status: 'approved',
          afterApprovedLines: [
            man(approved),
            line('I closed my eyes.'),
            memory("This time, I didn't try to remember everything. I let the memory come back as it was: incomplete, a little faded, but still there."),
            line('Maybe that was enough.'),
          ],
        },
      ]),
    ],
  },
  {
    id: 6,
    title: 'Fourth exchange',
    clock: '11:55 PM',
    motif: 'exchange4',
    camera: { ...camera([1.57, 1.62, 1.04], [0.61, 1.25, -1.36], 0.23, 0.21), fov: 37 },
    mobileCamera: { position: [1.06, 1.72, 1.37], target: [0.94, 0.67, -1.42], fov: 60, focus: [0.94, 1.18, -1.42] },
    grade: grade({ envWarmth: 0.86, envNight: 0.47, bloomAmount: 0.42, haloStrength: 0.2, bgColorHex: '#302520' }),
    steps: [
      heading('Fourth exchange'),
      heading(fourthRequest),
      line('I remembered the excitement of Christmas as a child. The anticipation of staying awake, the decorations around the house, the noise outside, and the feeling that something wonderful was always about to happen.'),
      line('Back then, Christmas seemed to last forever.'),
      line('I wondered if I could have just one more night of that.'),
      exchange(4, 'Fourth exchange', fourthRequest, [
        { label: 'The first time I traveled alone', status: 'denied' },
        {
          label: 'The nights my friends and I stayed up playing games and talking on call',
          status: 'approved',
          afterApprovedLines: [
            man(approved),
            memory('I remembered those calls that would stretch late into the night. The games, the laughter, the random conversations that went nowhere, and the occasional silence when someone had fallen asleep without hanging up.'),
            line('There were nights when we stayed awake until morning without even realizing how late it had gotten.'),
            line('I missed that.'),
          ],
        },
      ]),
    ],
  },
  {
    id: 7,
    title: 'Fifth exchange',
    clock: '11:57 PM',
    motif: 'exchange5',
    camera: { ...camera([1.33, 1.42, 0.78], [0.59, 1.18, -1.37], 0.14, 0.15), fov: 39 },
    mobileCamera: { position: [1.01, 1.57, 1.27], target: [0.94, 0.56, -1.42], fov: 59, focus: [0.94, 1.08, -1.42] },
    grade: grade({ envWarmth: 0.29, envNight: 0.88, tintColorHex: '#c3b5d6', vignetteColorHex: '#120f1b', vignetteFrom: 0.22, bgColorHex: '#191422' }),
    steps: [
      heading('Fifth exchange'),
      line('I had been quiet for a while now.'),
      line("There was one last thing I wanted to ask for. Something I couldn't quite put into words, but something I knew I had been missing for a long time."),
      heading(fifthRequest),
      line('I thought about the person I used to be. The girl who never really questioned how things were because she assumed they would always be that way.'),
      line("She didn't know that people would grow apart, that familiar places would eventually feel unfamiliar, or that even the happiest moments would become things she could only look back on."),
      line('I wondered if I could see her again.'),
      exchange(5, 'Fifth exchange', fifthRequest, [
        {
          label: 'This life I no longer recognize',
          status: 'approved',
          requiresConfirm: true,
          confirmPrompt: 'FINAL EXCHANGE · THIS CANNOT BE UNDONE.',
          afterApprovedLines: [
            man(approved),
            line("I didn't smile this time."),
            line('I just sat there, staring at the ceiling, trying to understand what I had agreed to give away.'),
          ],
        },
      ]),
    ],
  },
  {
    id: 8,
    title: 'The end of the transaction',
    clock: '11:58 PM',
    motif: 'ending',
    camera: camera([1.73, 1.62, 1.44], [-0.16, 1.01, -0.66], 0.14, 0.14),
    mobileCamera: { position: [0.31, 1.86, 2.55], target: [0.2, 0.17, -1.18], fov: 67, focus: [0.55, 1, -0.96] },
    grade: grade({ envWarmth: 0.4, envNight: 0.92, bloomAmount: 0.16, bokehFNumber: 4.5, bgColorHex: '#111017', borderColorHex: '#e0d8ce' }),
    anchor: { id: 'press-camera', position: [0.72, 1.10, -0.84], label: 'Press the power button', action: 'cameraClick' },
    steps: [
      heading('The end of the transaction'),
      line('I looked at my phone. The call was still going.'),
      line("I couldn't think of anything else I wanted to trade. At least, nothing that came to mind."),
      speak("Okay, I think that's it.", 'endCall'),
      man('"Wonderful. Have a great day."'),
      line('The call ended.'),
      line('I placed my phone on the bedside table and stared at the ceiling for a while.'),
      line('Outside, the neighborhood was still alive. Firecrackers continued to go off, people were laughing, and somewhere, a family was probably counting down to midnight together.'),
      line('I checked the time.'),
      line('It was almost Christmas.', 'narrative', { clock: '11:59 PM' }),
      line('For a moment, I wondered if any of it had actually happened. The advertisement, the phone call, the exchanges. Maybe I had just been tired. Maybe I had fallen asleep without realizing it.'),
      line('I reached for my phone again, but something caught my attention.'),
      line('The old digital camera was still inside my drawer. I picked it up and pressed the power button.'),
      {
        kind: 'cameraInteract',
        prompts: ['Press the power button', 'Try again'],
        responses: [
          ['Nothing.'],
          [
            'Still nothing.',
            "I couldn't remember why I had kept it for so long.",
            'I put it back and returned to bed.',
            'Maybe getting something back meant having to leave something else behind. Maybe that was the point of the whole thing.',
          ],
        ],
      },
      {
        ...choice('Turn off the lights', { effect: 'lightsOff' }),
        anchor: { id: 'flip-lamp', position: [-0.436, 0.878, -1.687], label: 'Turn off the lights', action: 'lightsOff' },
      },
      line('I turned off the lights.', 'narrative', { clock: '12:00 AM' }),
      line('For the first time that night, I stopped scrolling.'),
    ],
  },
];
