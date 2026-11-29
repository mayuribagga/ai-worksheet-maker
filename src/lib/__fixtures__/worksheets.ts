import type { Worksheet, WorksheetMeta } from "../worksheet";

// Example worksheets for each age group, written the way Claude is asked to
// write them. Tests check they're valid and fit their grade.
export const fixtures: { name: string; meta: WorksheetMeta; worksheet: Worksheet }[] = [
  {
    name: "Grade 2 Core French picture vocabulary",
    meta: { grade: 2, subject: "french", topicId: "food-and-drinks", kind: "worksheet" },
    worksheet: {
      title: "J'aime les fruits !",
      instructions: "Look at the pictures. Learn the French words for fruit.",
      sections: [
        {
          title: "Part 1: Look and say",
          instructions: "Say each word out loud.",
          stimulus: {
            kind: "visual",
            visual: {
              kind: "picture-cards",
              cards: [
                { picture: "apple", label: "la pomme" },
                { picture: "banana", label: "la banane" },
                { picture: "strawberry", label: "la fraise" },
                { picture: "orange", label: "l'orange" },
              ],
            },
          },
          layout: "cards",
          questions: [
            {
              type: "matching",
              prompt: "Match the picture to the word.",
              pairs: [
                { term: "", match: "la pomme", picture: "apple" },
                { term: "", match: "la banane", picture: "banana" },
                { term: "", match: "la fraise", picture: "strawberry" },
              ],
              marks: 3,
            },
          ],
        },
        {
          title: "Part 2: J'aime… Je n'aime pas…",
          instructions: "Use the word bank. Write the missing word.",
          stimulus: { kind: "word-bank", words: ["pomme", "banane", "fraise"] },
          questions: [
            { type: "fill-in-the-blank", prompt: "J'aime la ___ rouge.", answers: ["pomme"], marks: 1, visual: { kind: "pictures", groups: [{ picture: "apple", count: 1 }] } },
            { type: "fill-in-the-blank", prompt: "La ___ est jaune.", answers: ["banane"], marks: 1, visual: { kind: "pictures", groups: [{ picture: "banana", count: 1 }] } },
            { type: "fill-in-the-blank", prompt: "J'aime la ___ !", answers: ["fraise"], marks: 1, visual: { kind: "pictures", groups: [{ picture: "strawberry", count: 1 }] } },
            { type: "true-false", statement: "La banane est rouge.", answer: false, explanation: "A banana is yellow: la banane est jaune.", marks: 1 },
            { type: "short-answer", prompt: "Draw your favourite fruit. Write: J'aime ___.", lines: 2, answer: "Any fruit, e.g. J'aime la fraise.", marks: 2 },
          ],
        },
      ],
    },
  },
  {
    name: "Grade 3 math morning work",
    meta: { grade: 3, subject: "math", topicId: "fractions", kind: "practice" },
    worksheet: {
      title: "Fraction Morning Work",
      instructions: "Read each box carefully. Show your thinking.",
      notes: [{ heading: "What is a fraction?", points: ["A fraction names equal parts of a whole.", "The bottom number tells how many equal parts. The top number tells how many we count."], example: "3/4 means 3 of 4 equal parts." }],
      sections: [
        {
          title: "Box it up",
          instructions: "Answer each box.",
          layout: "cards",
          questions: [
            { type: "fill-in-the-blank", prompt: "___ out of 4 parts are shaded.", answers: ["3"], marks: 1, visual: { kind: "fraction", model: "bar", parts: 4, shaded: 3 } },
            { type: "multiple-choice", prompt: "What fraction is shaded?", choices: ["1/2", "1/3", "1/4"], answerIndex: 2, explanation: "1 of 4 equal parts is shaded.", marks: 1, visual: { kind: "fraction", model: "circle", parts: 4, shaded: 1 } },
            { type: "multiple-choice", prompt: "What time does the clock show?", choices: ["3:15", "3:45", "9:15"], answerIndex: 0, explanation: "The short hand is just past 3 and the long hand points to 3, which is 15 minutes.", marks: 1, visual: { kind: "clock", hour: 3, minute: 15 } },
            { type: "true-false", statement: "1/2 is bigger than 1/3.", answer: true, explanation: "Halves are bigger pieces than thirds.", marks: 1 },
            { type: "fill-in-the-blank", prompt: "A pizza cut into 6 equal slices. Each slice is ___ of the pizza.", answers: ["1/6"], marks: 1 },
            { type: "multiple-choice", prompt: "How many thirds make one whole?", choices: ["2", "3", "6"], answerIndex: 1, explanation: "3 thirds make 1 whole.", marks: 1 },
            { type: "fill-in-the-blank", prompt: "The time is ___.", answers: ["7:30"], marks: 1, visual: { kind: "clock", hour: 7, minute: 30 } },
          ],
        },
        {
          title: "Pizza day",
          instructions: "Use the graph to answer.",
          stimulus: { kind: "visual", visual: { kind: "bar-graph", title: "Slices eaten at lunch", categories: ["Ana", "Ben", "Kai", "Zoe"], values: [3, 5, 2, 4], valueLabel: "Slices" } },
          questions: [
            { type: "short-answer", prompt: "Who ate the most slices? How many?", lines: 1, answer: "Ben ate 5 slices.", marks: 1 },
            { type: "show-your-work", prompt: "Each pizza has 8 slices. Ana and Kai shared one pizza. What fraction of the pizza did they eat?", answer: "5/8", solution: ["Ana ate 3 and Kai ate 2.", "3 + 2 = 5 slices.", "5 out of 8 slices is 5/8."], marks: 3 },
          ],
        },
      ],
    },
  },
  {
    name: "Grade 2 Social Studies community map",
    meta: { grade: 2, subject: "social-studies", topicId: "how-people-live-around-the-world", kind: "worksheet" },
    worksheet: {
      title: "My Community Map",
      instructions: "Look at the map. Answer the questions.",
      sections: [
        {
          title: "Find it on the map",
          instructions: "Use the letters and numbers to find each place.",
          stimulus: {
            kind: "visual",
            visual: {
              kind: "grid-map",
              title: "Maple Street",
              columns: 5,
              rows: 4,
              compass: true,
              places: [
                { label: "School", picture: "school", column: 1, row: 1 },
                { label: "Park", picture: "tree", column: 4, row: 1 },
                { label: "Store", picture: "shopping-cart", column: 2, row: 3 },
                { label: "Home", picture: "house", column: 5, row: 4 },
              ],
            },
          },
          questions: [
            { type: "fill-in-the-blank", prompt: "The school is in square ___.", answers: ["A1"], marks: 1 },
            { type: "multiple-choice", prompt: "What is in square D1?", choices: ["the park", "the store", "home"], answerIndex: 0, explanation: "Column D, row 1 has the park.", marks: 1 },
            { type: "true-false", statement: "The park is north of the store.", answer: true, explanation: "The park is in row 1, higher on the map than the store in row 3.", marks: 1 },
            { type: "short-answer", prompt: "Which place would you like to visit? Why?", lines: 2, answer: "Any place with a reason, e.g. The park, because I like to play.", marks: 2 },
          ],
        },
        {
          title: "Needs and wants",
          instructions: "Match each picture to the word.",
          questions: [
            {
              type: "matching",
              prompt: "Is it a need or a want?",
              pairs: [
                { term: "Water", match: "need", picture: "water-drop" },
                { term: "Balloon", match: "want", picture: "balloon" },
                { term: "Coat in winter", match: "keeps us warm", picture: "coat" },
              ],
              marks: 3,
            },
            {
              type: "multiple-choice",
              prompt: "Which shape is a stop sign?",
              choices: ["circle", "octagon", "triangle"],
              answerIndex: 1,
              explanation: "A stop sign has 8 sides, so it is an octagon.",
              marks: 1,
              visual: { kind: "shapes", shapes: ["circle", "octagon", "triangle"] },
            },
          ],
        },
      ],
    },
  },
  {
    name: "Grade 6 diagram gallery",
    meta: { grade: 6, subject: "math", topicId: "area-of-composite-shapes", kind: "worksheet" },
    worksheet: {
      title: "Diagram check",
      instructions: "Use each diagram to answer the question.",
      sections: [
        {
          title: "Part A: Number sense",
          instructions: "Answer each question.",
          questions: [
            { type: "fill-in-the-blank", prompt: "The array shows 4 × 6 = ___.", answers: ["24"], marks: 1, visual: { kind: "array", rows: 4, columns: 6 } },
            { type: "fill-in-the-blank", prompt: "The blocks show the number ___.", answers: ["247"], marks: 1, visual: { kind: "base-ten", hundreds: 2, tens: 4, ones: 7 } },
            { type: "fill-in-the-blank", prompt: "The money adds up to $___.", answers: ["3.40"], marks: 1, visual: { kind: "coins", money: ["toonie", "loonie", "quarter", "dime", "nickel"] } },
          ],
        },
        {
          title: "Part B: Geometry and measurement",
          instructions: "Use the measurements shown.",
          questions: [
            { type: "show-your-work", prompt: "Find the area of the rectangle.", answer: "96 cm²", solution: ["A = l × w", "A = 12 × 8 = 96 cm²"], marks: 2, visual: { kind: "measured-shape", shape: "rectangle", labels: { width: "12 cm", height: "8 cm" } } },
            { type: "show-your-work", prompt: "Find the area of the triangle.", answer: "30 m²", solution: ["A = b × h ÷ 2", "A = 10 × 6 ÷ 2 = 30 m²"], marks: 2, visual: { kind: "measured-shape", shape: "triangle", labels: { width: "10 m", height: "6 m" } } },
            { type: "multiple-choice", prompt: "What kind of angle is this?", choices: ["acute", "right", "obtuse"], answerIndex: 2, explanation: "It is greater than 90° and less than 180°.", marks: 1, visual: { kind: "angle", degrees: 125 } },
            { type: "short-answer", prompt: "Name the shape made by joining A, B, C and D.", lines: 1, answer: "A rectangle.", marks: 1, visual: { kind: "coordinate-plane", xMin: -5, xMax: 5, yMin: -5, yMax: 5, points: [{ label: "A", x: -3, y: 2 }, { label: "B", x: 3, y: 2 }, { label: "C", x: 3, y: -2 }, { label: "D", x: -3, y: -2 }], connect: true } },
            { type: "short-answer", prompt: "What is the volume of the prism?", lines: 1, answer: "60 cm³ (5 × 4 × 3)", marks: 2, visual: { kind: "measured-shape", shape: "rectangular-prism", labels: { width: "5 cm", height: "3 cm", depth: "4 cm" } } },
          ],
        },
        {
          title: "Part C: Data and thinking",
          instructions: "Read each diagram carefully.",
          questions: [
            { type: "short-answer", prompt: "Which month was warmest in Ottawa?", lines: 1, answer: "July (21 °C).", marks: 1, visual: { kind: "line-graph", title: "Ottawa average temperature", xLabels: ["Jan", "Mar", "May", "Jul", "Sep", "Nov"], series: [{ name: "Ottawa", values: [-10, -3, 13, 21, 15, 1] }], valueLabel: "°C" } },
            { type: "short-answer", prompt: "What percent of students walk to school?", lines: 1, answer: "40%", marks: 1, visual: { kind: "circle-graph", title: "How we get to school", categories: ["Walk", "Bus", "Car", "Bike"], values: [12, 9, 6, 3] } },
            { type: "fill-in-the-blank", prompt: "Confederation happened in ___.", answers: ["1867"], marks: 1, visual: { kind: "timeline", title: "Building Canada", events: [{ date: "1867", label: "Confederation" }, { date: "1870", label: "Manitoba joins" }, { date: "1885", label: "Railway finished" }, { date: "1905", label: "" }] } },
            { type: "short-answer", prompt: "Add one thing to each part of the Venn diagram.", lines: 2, answer: "Answers vary, e.g. Squares: 4 equal sides; Both: 4 right angles; Rectangles: 2 long sides.", marks: 2, visual: { kind: "venn", leftTitle: "Squares", rightTitle: "Rectangles", left: ["All sides equal", ""], both: ["4 right angles", ""], right: ["Opposite sides equal", ""] } },
            { type: "short-answer", prompt: "Fill in the missing step of the water cycle.", lines: 1, answer: "Condensation", marks: 1, visual: { kind: "flow", style: "cycle", steps: ["Evaporation", "", "Precipitation", "Collection"] } },
          ],
        },
      ],
    },
  },
];
