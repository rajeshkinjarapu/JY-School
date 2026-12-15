import type { PaperSection } from '../../components/QuestionBank/LiveLatexPreview';

export const DEMO_ACADEMIC_100_SECTIONS: PaperSection[] = [
  {
    id: 'demo-sec-a',
    name: 'SECTION - A',
    sectionType: 'MCQ',
    instructions: 'Choose the correct option. Each question carries 1 Mark.',
    totalQuestions: '20',
    attemptCount: '20',
    marksPerQuestion: '1',
    layout: '2-col',
    numberingMode: 'continue',
    marksMode: 'uniform',
    content: `1. Solve for $x$: $3x - 7 = 14$
(A) 5
(B) 7
(C) 9
(D) 21

2. The SI unit of force is:
(A) Joule
(B) Watt
(C) Newton
(D) Pascal

3. If $\\sin\\theta = \\frac{1}{2}$ for acute $\\theta$, then $\\theta$ equals:
(A) $30^\\circ$
(B) $45^\\circ$
(C) $60^\\circ$
(D) $90^\\circ$

4. Which gas is evolved when dilute $\\text{HCl}$ reacts with Zinc?
(A) Oxygen
(B) Hydrogen
(C) Nitrogen
(D) Carbon dioxide

5. The sum of roots of $x^2 - 7x + 12 = 0$ is:
(A) $-7$
(B) $7$
(C) $12$
(D) $-12$

6. What is the focal length of a convex lens of power $+2\\text{ D}$?
(A) $0.25\\text{ m}$
(B) $0.5\\text{ m}$
(C) $1.0\\text{ m}$
(D) $2.0\\text{ m}$

7. The pH value of pure distilled water at $25^\\circ\\text{C}$ is:
(A) 0
(B) 5
(C) 7
(D) 14

8. If $A(2, 3)$ and $B(6, 7)$ are two points, their midpoint is:
(A) $(4, 5)$
(B) $(3, 5)$
(C) $(4, 4)$
(D) $(8, 10)$

9. Ohm's law is mathematically represented as:
(A) $V = IR$
(B) $V = \\frac{I}{R}$
(C) $R = VI$
(D) $I = VR$

10. Which organelle is called the "Powerhouse of the Cell"?
(A) Nucleus
(B) Ribosome
(C) Mitochondria
(D) Golgi apparatus

11. Find the 8th term of the AP: $3, 8, 13, 18, \\dots$
(A) 33
(B) 38
(C) 43
(D) 48

12. Chemical formula of Washing Soda is:
(A) $\\text{NaHCO}_3$
(B) $\\text{Na}_2\\text{CO}_3 \\cdot 10\\text{H}_2\\text{O}$
(C) $\\text{NaOH}$
(D) $\\text{CaOCl}_2$

13. Escape velocity from Earth is approximately:
(A) $7.9\\text{ km/s}$
(B) $9.8\\text{ km/s}$
(C) $11.2\\text{ km/s}$
(D) $15.0\\text{ km/s}$

14. The area of a circle of radius $r = 7\\text{ cm}$ ($\\pi = \\frac{22}{7}$) is:
(A) $44\\text{ cm}^2$
(B) $154\\text{ cm}^2$
(C) $308\\text{ cm}^2$
(D) $77\\text{ cm}^2$

15. Which metal is liquid at room temperature?
(A) Sodium
(B) Mercury
(C) Copper
(D) Magnesium

16. The dimensional formula of Momentum is:
(A) $[MLT^{-1}]$
(B) $[MLT^{-2}]$
(C) $[ML^2T^{-2}]$
(D) $[M^0LT^{-1}]$

17. If $P(E) = 0.72$, then $P(\\text{not } E)$ is:
(A) 0.18
(B) 0.28
(C) 0.38
(D) 0.72

18. Which color of light bends the least in a glass prism?
(A) Violet
(B) Blue
(C) Green
(D) Red

19. Hybridization of Carbon in $\\text{CH}_4$ is:
(A) $sp$
(B) $sp^2$
(C) $sp^3$
(D) $dsp^2$

20. Evaluate $\\lim_{x \\to 0} \\frac{\\sin(5x)}{x}$:
(A) 0
(B) 1
(C) 5
(D) $\\frac{1}{5}$`,
  },
  {
    id: 'demo-sec-b',
    name: 'SECTION - B',
    sectionType: 'ASSERTION_REASON',
    instructions: 'Read Assertion (A) and Reason (R) carefully and choose the correct option.',
    totalQuestions: '4',
    attemptCount: '4',
    marksPerQuestion: '1',
    layout: '1-col',
    numberingMode: 'continue',
    marksMode: 'uniform',
    content: `21. Assertion (A): Pure water is a poor conductor of electricity.
Reason (R): Pure water lacks free ions to conduct electric charge.
(A) Both A and R are true and R is the correct explanation of A.
(B) Both A and R are true but R is not the correct explanation of A.
(C) A is true but R is false.
(D) A is false but R is true.

22. Assertion (A): The discriminant of $x^2 - 4x + 4 = 0$ is zero.
Reason (R): A quadratic equation with zero discriminant has two equal real roots.
(A) Both A and R are true and R is the correct explanation of A.
(B) Both A and R are true but R is not the correct explanation of A.
(C) A is true but R is false.
(D) A is false but R is true.

23. Assertion (A): A concave mirror can form both real and virtual images.
Reason (R): The nature of the image depends on the position of the object relative to the focus.
(A) Both A and R are true and R is the correct explanation of A.
(B) Both A and R are true but R is not the correct explanation of A.
(C) A is true but R is false.
(D) A is false but R is true.

24. Assertion (A): Copper does not displace hydrogen from dilute hydrochloric acid.
Reason (R): Copper lies below hydrogen in the reactivity series.
(A) Both A and R are true and R is the correct explanation of A.
(B) Both A and R are true but R is not the correct explanation of A.
(C) A is true but R is false.
(D) A is false but R is true.`,
  },
  {
    id: 'demo-sec-c',
    name: 'SECTION - C',
    sectionType: 'VSA',
    instructions: 'Very Short Answer Questions. Answer in 2–3 sentences. Each carries 2 Marks.',
    totalQuestions: '8',
    attemptCount: '8',
    marksPerQuestion: '2',
    layout: '1-col',
    numberingMode: 'continue',
    marksMode: 'uniform',
    content: `25. Find the HCF and LCM of $24$ and $36$ by prime factorization method.

26. Define Snell's Law of Refraction and write its mathematical expression.

27. Balance the following chemical equation: $\\text{Fe} + \\text{H}_2\\text{O} \\rightarrow \\text{Fe}_3\\text{O}_4 + \\text{H}_2$.

28. Find the distance between the points $P(2, -3)$ and $Q(10, 3)$.

29. Why is tungsten used exclusively as filament in incandescent electric bulbs?

30. What is a neutralization reaction? Give one balanced chemical example.

31. Find the sum of the first 15 terms of the arithmetic progression $5, 9, 13, 17, \\dots$

32. State two differences between Aerobic and Anaerobic respiration.`,
  },
  {
    id: 'demo-sec-d',
    name: 'SECTION - D',
    sectionType: 'SA',
    instructions: 'Short Answer Questions. Answer with neat steps/diagrams. Each carries 3 Marks.',
    totalQuestions: '8',
    attemptCount: '8',
    marksPerQuestion: '3',
    layout: '1-col',
    numberingMode: 'continue',
    marksMode: 'uniform',
    content: `33. Prove that $\\sqrt{5}$ is an irrational number.

34. An object $4\\text{ cm}$ high is placed at $25\\text{ cm}$ in front of a concave mirror of focal length $15\\text{ cm}$. Find the position, nature, and height of the image.

35. Explain the Chlor-Alkali process with a balanced chemical equation and mention one use of each product.

36. Solve the pair of linear equations: $2x + 3y = 11$ and $2x - 4y = -24$, and hence find $m$ if $y = mx + 3$.

37. Derive the equivalent resistance of three resistors $R_1, R_2, R_3$ connected in parallel.

38. Prove the trigonometric identity: $\\frac{\\sin\\theta - 2\\sin^3\\theta}{2\\cos^3\\theta - \\cos\\theta} = \\tan\\theta$.

39. Describe the structure and function of a Nephron in the human excretory system.

40. A metallic sphere of radius $4.2\\text{ cm}$ is melted and recast into a cylinder of radius $6\\text{ cm}$. Find the height of the cylinder.`,
  },
  {
    id: 'demo-sec-e',
    name: 'SECTION - E',
    sectionType: 'LA',
    instructions: 'Long Answer Questions. Attempt all questions with complete derivations. Each carries 5 Marks.',
    totalQuestions: '4',
    attemptCount: '4',
    marksPerQuestion: '5',
    layout: '1-col',
    numberingMode: 'continue',
    marksMode: 'uniform',
    content: `41. State and prove the Basic Proportionality Theorem (Thales Theorem). Using it, prove that a line drawn through the midpoint of one side of a triangle parallel to another side bisects the third side.

42. (a) State Joule's Law of Heating. Derive $H = I^2Rt$.
(b) An electric iron of resistance $20\\,\\Omega$ draws a current of $5\\text{ A}$. Calculate the heat developed in $30\\text{ seconds}$.

43. What are homologous series? Explain the chemical properties of Ethanol and Ethanoic acid with balanced equations for Esterification and Saponification.

44. A train travels $360\\text{ km}$ at a uniform speed. If the speed had been $5\\text{ km/h}$ more, it would have taken $1\\text{ hour}$ less for the same journey. Find the speed of the train.`,
  },
  {
    id: 'demo-sec-f',
    name: 'SECTION - F',
    sectionType: 'CASE_STUDY',
    instructions: 'Case-Based / Source-Based Questions. Read the passage and answer the sub-questions. Each carries 4 Marks.',
    totalQuestions: '4',
    attemptCount: '4',
    marksPerQuestion: '4',
    layout: '1-col',
    numberingMode: 'continue',
    marksMode: 'uniform',
    content: `45. **Case Study — Optics:** A student uses a concave mirror to project a sharp image of a distant tree onto a white screen placed $20\\text{ cm}$ from the mirror.
(i) What is the focal length of the mirror? (1M)
(ii) Where should an object be placed to obtain a real, inverted image of the same size? (1M)
(iii) Draw the ray diagram when the object is placed between $F$ and $P$. (2M)

46. **Case Study — Arithmetic Progression:** In a school auditorium, the first row has $15$ seats, the second row has $19$ seats, the third row has $23$ seats, and so on.
(i) How many seats are in the 12th row? (2M)
(ii) Which row has exactly $59$ seats? (2M)

47. **Case Study — Acids, Bases & Salts:** A farmer tests the soil of his field and finds its pH is $4.8$, which is too acidic for optimal crop growth.
(i) Name two substances the farmer can add to neutralize the excess acidity. (2M)
(ii) Why does tooth decay start when the pH of the mouth falls below $5.5$? (2M)

48. **Case Study — Quadratic Applications:** A rectangular park has perimeter $80\\text{ m}$ and area $400\\text{ m}^2$.
(i) Form a quadratic equation in terms of length $l$. (2M)
(ii) Find the dimensions of the rectangular park. (2M)`,
  },
];
