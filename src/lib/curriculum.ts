// The curriculum is generated, not hardcoded to one subject: a goal in the
// user's own words is matched to the closest domain shape, then turned into
// phases -> topics -> concepts. Everything the app quizzes on has a real
// definition behind it, which is what makes the Gate honest.

export interface SeedConcept {
  name: string
  blurb: string
}
export interface SeedTopic {
  title: string
  hours: number
  kind: 'read' | 'code' | 'build'
  concepts: SeedConcept[]
}
export interface SeedPhase {
  title: string
  subtitle: string
  hours: number
  topics: SeedTopic[]
}
export interface Seed {
  domain: string
  phases: SeedPhase[]
}

const c = (name: string, blurb: string): SeedConcept => ({ name, blurb })

export const DSA: Seed = {
  domain: 'Data Structures & Algorithms',
  phases: [
    {
      title: 'Foundations',
      subtitle: 'Complexity, arrays, hashing',
      hours: 18,
      topics: [
        {
          title: 'Complexity analysis',
          hours: 5,
          kind: 'read',
          concepts: [
            c('Time complexity', 'How running time grows with input size, expressed as an upper bound like O(n log n) after dropping constants.'),
            c('Space complexity', 'The extra memory an algorithm needs beyond its input, counted the same way running time is.'),
            c('Amortised cost', 'The average cost per operation across a sequence, which is why appending to a dynamic array is O(1) on average even when it resizes.'),
          ],
        },
        {
          title: 'Arrays and strings',
          hours: 7,
          kind: 'code',
          concepts: [
            c('Contiguous arrays', 'Elements stored back to back in memory, which makes index access O(1) and insertion in the middle O(n).'),
            c('Prefix sums', 'A running total array that turns any range-sum query into a single subtraction, trading O(n) memory for O(1) queries.'),
            c('In-place two-pointer scan', 'Walking one pointer from each end to avoid allocating a second array, common in reversal, partitioning and palindrome checks.'),
          ],
        },
        {
          title: 'Hash maps',
          hours: 6,
          kind: 'code',
          concepts: [
            c('Hashing', 'Mapping a key to a bucket index with a hash function so lookup becomes constant time on average.'),
            c('Collision handling', 'Chaining or open addressing, the two ways a hash table stores keys that hash to the same bucket.'),
            c('Frequency counting', 'One pass to build value-to-count, which converts many O(n squared) searches into O(n).'),
          ],
        },
      ],
    },
    {
      title: 'Core structures',
      subtitle: 'Lists, stacks, trees',
      hours: 22,
      topics: [
        {
          title: 'Linked lists',
          hours: 6,
          kind: 'code',
          concepts: [
            c('Singly linked list', 'Nodes holding a value and a next pointer, giving O(1) insertion at a known node but O(n) lookup by index.'),
            c('Dummy head', 'A sentinel node before the real head so deletion and insertion at the front need no special case.'),
            c('Fast and slow pointers', 'Two pointers moving at different speeds to find the middle or detect a cycle without extra memory.'),
          ],
        },
        {
          title: 'Stacks and queues',
          hours: 7,
          kind: 'code',
          concepts: [
            c('LIFO stack', 'Last in, first out, which is the structure behind recursion, undo and bracket matching.'),
            c('FIFO queue', 'First in, first out, the structure behind breadth-first search and scheduling.'),
            c('Monotonic stack', 'A stack kept sorted so each element is pushed and popped at most once, giving O(n) for next-greater-element problems.'),
          ],
        },
        {
          title: 'Trees',
          hours: 9,
          kind: 'code',
          concepts: [
            c('Binary search tree', 'A tree where every left descendant is smaller and right is larger, giving O(log n) search when balanced.'),
            c('Tree traversal orders', 'Preorder, inorder and postorder differ in when the node is visited relative to its children.'),
            c('Heap', 'A complete binary tree where the parent dominates its children, giving O(log n) insert and O(1) peek at the extreme.'),
          ],
        },
      ],
    },
    {
      title: 'Problem solving',
      subtitle: 'The patterns interviewers test',
      hours: 26,
      topics: [
        {
          title: 'Two pointers',
          hours: 6,
          kind: 'code',
          concepts: [
            c('Opposite-end pointers', 'Left and right indices moving toward each other on a sorted array, used for pair-sum and palindrome problems.'),
            c('Same-direction pointers', 'A write pointer trailing a read pointer to compact or deduplicate an array in place.'),
          ],
        },
        {
          title: 'Sliding window',
          hours: 8,
          kind: 'code',
          concepts: [
            c('Fixed window', 'A window of constant width moved across the array while updating a running statistic instead of recomputing it.'),
            c('Variable window', 'Expand the right edge, shrink the left edge while the window breaks the constraint, tracking the best valid window.'),
            c('Window state', 'The running count, sum or frequency map that makes each window update O(1) instead of O(k).'),
          ],
        },
        {
          title: 'Binary search',
          hours: 6,
          kind: 'code',
          concepts: [
            c('Search space invariant', 'The half-open or closed interval that always contains the answer, which is what makes binary search correct.'),
            c('Search on the answer', 'Binary searching over a monotone yes-no condition on the answer itself, not on an array index.'),
          ],
        },
        {
          title: 'Recursion and backtracking',
          hours: 6,
          kind: 'code',
          concepts: [
            c('Base case and reduction', 'Every recursion needs a terminating case and a step that strictly shrinks the problem.'),
            c('Backtracking', 'Choose, explore, un-choose: building candidates incrementally and undoing a choice before trying the next.'),
          ],
        },
      ],
    },
    {
      title: 'Advanced',
      subtitle: 'Graphs, dynamic programming, greedy',
      hours: 30,
      topics: [
        {
          title: 'Graphs',
          hours: 10,
          kind: 'code',
          concepts: [
            c('Adjacency list', 'Storing neighbours per vertex, which is the memory-efficient default for sparse graphs.'),
            c('BFS and DFS', 'BFS explores level by level and finds shortest paths in unweighted graphs; DFS goes deep and suits connectivity and cycle checks.'),
            c('Topological order', "A linear order of a DAG where every edge points forward, computed by Kahn's algorithm or DFS finishing times."),
          ],
        },
        {
          title: 'Dynamic programming',
          hours: 12,
          kind: 'code',
          concepts: [
            c('Optimal substructure', 'The property that lets a problem be solved by combining optimal solutions to its subproblems.'),
            c('Overlapping subproblems', 'Repeated identical subproblems, which is why memoising turns exponential recursion into polynomial time.'),
            c('State and transition', 'The definition of what dp[i] means and the recurrence that fills it, which is where most DP mistakes happen.'),
          ],
        },
        {
          title: 'Greedy',
          hours: 8,
          kind: 'code',
          concepts: [
            c('Greedy choice property', 'A locally optimal choice that can be proven to lead to a global optimum, which is what makes greedy valid.'),
            c('Exchange argument', 'Proving a greedy algorithm correct by swapping any optimal solution toward the greedy one without making it worse.'),
          ],
        },
      ],
    },
    {
      title: 'Assessment',
      subtitle: 'Prove it under time',
      hours: 12,
      topics: [
        {
          title: 'Timed sets',
          hours: 8,
          kind: 'build',
          concepts: [
            c('Pattern recognition under time', 'Naming the pattern in the first two minutes, which is the real interview skill and the one most people never practise.'),
            c('Mock interview loop', 'Talk through the approach, code it, then test it aloud: the three phases an interviewer scores separately.'),
          ],
        },
        {
          title: 'Weak-area repair',
          hours: 4,
          kind: 'build',
          concepts: [
            c('Failure log', 'A record of every problem you could not solve, with the exact reason, which is the only list worth revising from.'),
          ],
        },
      ],
    },
  ],
}

export const AI: Seed = {
  domain: 'AI Engineering',
  phases: [
    {
      title: 'Foundations',
      subtitle: 'How models actually learn',
      hours: 16,
      topics: [
        {
          title: 'ML fundamentals',
          hours: 8,
          kind: 'read',
          concepts: [
            c('Supervised learning', 'Learning a mapping from inputs to labels using examples, then generalising to unseen inputs.'),
            c('Loss and gradient descent', 'A number measuring how wrong the model is, and the step that moves parameters downhill along its gradient.'),
            c('Overfitting and regularisation', 'Fitting noise in the training set instead of the pattern; regularisation, early stopping and more data all fight it.'),
          ],
        },
        {
          title: 'Evaluation',
          hours: 8,
          kind: 'read',
          concepts: [
            c('Train, validation, test split', 'Three disjoint sets: learn on one, tune on another, report on a set you never touched.'),
            c('Precision and recall', 'Of the items you flagged, how many were right; of the items that mattered, how many you found.'),
            c('Data leakage', 'Information from the test set or the future sneaking into training, which produces a score that will not survive production.'),
          ],
        },
      ],
    },
    {
      title: 'LLMs',
      subtitle: 'Transformers, prompting, fine-tuning',
      hours: 20,
      topics: [
        {
          title: 'How transformers work',
          hours: 8,
          kind: 'read',
          concepts: [
            c('Attention', 'Each token weighing every other token to build a context-aware representation, which is what replaced recurrence.'),
            c('Tokenisation', 'Text split into subword units before it reaches the model, which is why models miscount characters and words.'),
            c('Context window', 'The maximum tokens a model can attend to at once, a hard limit on what can be reasoned over in a single call.'),
          ],
        },
        {
          title: 'Adapting a model',
          hours: 7,
          kind: 'build',
          concepts: [
            c('Prompting versus fine-tuning', 'Prompting changes the instruction; fine-tuning changes the weights. Prompting is cheaper, fine-tuning changes behaviour more reliably.'),
            c('Few-shot examples', 'Placing worked examples in the prompt so the model copies the shape of the answer rather than guessing it.'),
            c('LoRA', 'Fine-tuning small low-rank adapter matrices instead of all weights, making adaptation cheap enough to run on one GPU.'),
          ],
        },
        {
          title: 'Inference behaviour',
          hours: 5,
          kind: 'read',
          concepts: [
            c('Temperature and sampling', 'How randomness is applied to the next-token distribution: low for consistency, high for variety.'),
            c('Hallucination', 'Confident output not grounded in any source, reduced by retrieval, constraints and verification rather than by asking the model to try harder.'),
          ],
        },
      ],
    },
    {
      title: 'RAG',
      subtitle: 'Grounding answers in your own sources',
      hours: 24,
      topics: [
        {
          title: 'Embeddings and vector search',
          hours: 8,
          kind: 'build',
          concepts: [
            c('Embeddings', 'Text mapped to a vector so that similar meaning lands close together in space.'),
            c('Cosine similarity', 'The angle between two vectors, the usual way to rank a query against candidate chunks.'),
            c('Approximate nearest neighbour', 'Index structures like HNSW that trade a little recall for a large speed gain at scale.'),
          ],
        },
        {
          title: 'Chunking and indexing',
          hours: 8,
          kind: 'build',
          concepts: [
            c('Chunking strategy', 'How a document is split: too large and the embedding blurs, too small and the answer loses its context.'),
            c('Chunk overlap', 'Repeating the boundary text between chunks so an idea split across the cut is still retrievable.'),
            c('Metadata filtering', 'Restricting the search space by source, date or section before similarity is even computed.'),
          ],
        },
        {
          title: 'Retrieval quality',
          hours: 8,
          kind: 'build',
          concepts: [
            c('Hybrid search', 'Combining keyword and vector retrieval so exact terms keep working while meaning still matches.'),
            c('Reranking', 'A slower, more accurate model rescoring the top candidates from a fast first-stage retriever.'),
            c('Retrieval evaluation', 'Measuring recall at k and answer groundedness on a fixed question set, because retrieval quality is the ceiling on answer quality.'),
          ],
        },
      ],
    },
    {
      title: 'Agents',
      subtitle: 'Tools, loops, guardrails',
      hours: 22,
      topics: [
        {
          title: 'Tool use',
          hours: 8,
          kind: 'build',
          concepts: [
            c('Function calling', 'The model emitting a structured call with arguments that your code executes, then feeding the result back.'),
            c('Tool schema design', 'Clear names, tight argument types and honest descriptions, which decide whether the model uses the tool correctly.'),
          ],
        },
        {
          title: 'Agent loops',
          hours: 8,
          kind: 'build',
          concepts: [
            c('Plan and act loop', 'Observe, decide, act, check: the cycle an agent runs until the goal is met or a budget is spent.'),
            c('Stopping condition', 'The rule that ends the loop: task complete, budget exhausted or human approval required.'),
            c('State and memory', 'What the agent carries between steps, and what it must persist externally because the context will not hold it.'),
          ],
        },
        {
          title: 'Guardrails and evaluation',
          hours: 6,
          kind: 'read',
          concepts: [
            c('Human in the loop', 'A required approval before an irreversible action, the cheapest guardrail that actually works.'),
            c('Agent evaluation', 'Task success rate on a fixed set of scenarios, plus cost and step count, not vibes.'),
          ],
        },
      ],
    },
    {
      title: 'Build',
      subtitle: 'Ship one real system',
      hours: 18,
      topics: [
        {
          title: 'Capstone',
          hours: 18,
          kind: 'build',
          concepts: [
            c('End-to-end RAG system', 'Ingest, chunk, embed, retrieve, rerank, generate with citations, and evaluate on a held-out question set.'),
            c('Production concerns', 'Latency budgets, cost per query, caching, fallbacks and monitoring, the difference between a demo and a system.'),
          ],
        },
      ],
    },
  ],
}

export const MATH: Seed = {
  domain: 'Mathematics & Statistics',
  phases: [
    {
      title: 'Foundations',
      subtitle: 'The language underneath',
      hours: 14,
      topics: [
        {
          title: 'Functions and growth',
          hours: 5,
          kind: 'read',
          concepts: [
            c('Function composition', 'Chaining functions so the output of one is the input of the next.'),
            c('Asymptotic growth', 'Comparing functions as inputs grow, which is why logarithms and exponentials behave so differently in practice.'),
          ],
        },
        {
          title: 'Combinatorics',
          hours: 5,
          kind: 'code',
          concepts: [
            c('Permutations and combinations', 'Ordered versus unordered selection, the difference between nPr and nCr.'),
            c('Inclusion-exclusion', 'Counting a union by adding sizes and subtracting overlaps.'),
          ],
        },
        {
          title: 'Sequences and series',
          hours: 4,
          kind: 'read',
          concepts: [
            c('Arithmetic and geometric series', 'Closed forms for constant-difference and constant-ratio sums.'),
          ],
        },
      ],
    },
    {
      title: 'Linear algebra',
      subtitle: 'Spaces, matrices, transformations',
      hours: 18,
      topics: [
        {
          title: 'Vectors',
          hours: 6,
          kind: 'read',
          concepts: [
            c('Linear independence', 'No vector in the set can be written as a combination of the others.'),
            c('Dot product', 'A scalar measuring alignment between vectors, which is where similarity and projection come from.'),
          ],
        },
        {
          title: 'Matrices',
          hours: 7,
          kind: 'code',
          concepts: [
            c('Matrix as transformation', 'A matrix acts on a vector by rotating, scaling or shearing it into a new space.'),
            c('Rank', 'The dimension of the output space, the number of genuinely independent directions a matrix preserves.'),
          ],
        },
        {
          title: 'Eigenvalues',
          hours: 5,
          kind: 'read',
          concepts: [
            c('Eigenvector', 'A direction a transformation only stretches, never rotates away from.'),
          ],
        },
      ],
    },
    {
      title: 'Probability',
      subtitle: 'Uncertainty, quantified',
      hours: 16,
      topics: [
        {
          title: 'Distributions',
          hours: 6,
          kind: 'read',
          concepts: [
            c('Random variable', 'A function assigning a number to each outcome of a random process.'),
            c('Normal distribution', 'The bell curve parameterised by mean and variance, which many sums of independent effects approach.'),
            c('Binomial distribution', 'The count of successes in n independent yes-no trials with a fixed probability.'),
          ],
        },
        {
          title: 'Conditional probability',
          hours: 6,
          kind: 'code',
          concepts: [
            c('Conditional probability', 'The probability of A given that B happened, which changes the denominator to the space of B.'),
            c('Bayes theorem', 'Turning a prior and a likelihood into a posterior, the arithmetic of updating belief with evidence.'),
            c('Independence', 'A and B are independent when knowing one tells you nothing about the other.'),
          ],
        },
        {
          title: 'Expectation',
          hours: 4,
          kind: 'read',
          concepts: [
            c('Expected value', 'The probability-weighted average of a random variable over many trials.'),
            c('Variance', 'The expected squared distance from the mean, the measure of spread.'),
          ],
        },
      ],
    },
    {
      title: 'Statistics',
      subtitle: 'From sample to claim',
      hours: 18,
      topics: [
        {
          title: 'Sampling',
          hours: 5,
          kind: 'read',
          concepts: [
            c('Central limit theorem', 'Sample means approach a normal distribution as sample size grows, regardless of the population shape.'),
            c('Standard error', 'The spread of a sample statistic across repeated samples, which shrinks with the square root of n.'),
          ],
        },
        {
          title: 'Inference',
          hours: 7,
          kind: 'code',
          concepts: [
            c('p-value', 'The probability of seeing data at least this extreme if the null hypothesis were true — not the probability the null is true.'),
            c('Confidence interval', 'A range that would contain the true value in the stated proportion of repeated samples.'),
          ],
        },
        {
          title: 'Regression',
          hours: 6,
          kind: 'code',
          concepts: [
            c('Least squares', 'Choosing coefficients that minimise the sum of squared residuals.'),
            c('R squared', 'The share of variance in the outcome explained by the model, which says nothing about causation.'),
          ],
        },
      ],
    },
  ],
}

export const READING: Seed = {
  domain: 'Deep Reading',
  phases: [
    {
      title: 'Material',
      subtitle: 'Choose and frame',
      hours: 6,
      topics: [
        {
          title: 'Selection',
          hours: 6,
          kind: 'read',
          concepts: [
            c('Source triage', 'Judging a book or document by its table of contents, structure and authority before committing hours to it.'),
            c('Question framing', 'Writing the three questions you want answered before reading, which turns passive reading into a search.'),
          ],
        },
      ],
    },
    {
      title: 'Active reading',
      subtitle: 'Understand, do not just pass your eyes over it',
      hours: 14,
      topics: [
        {
          title: 'Comprehension',
          hours: 8,
          kind: 'read',
          concepts: [
            c('Argument mapping', 'Extracting claim, evidence and assumption from a passage so you can test the reasoning rather than memorise the conclusion.'),
            c('Summarise in your own words', 'Rewriting a section without looking at it, the fastest test of whether you actually understood it.'),
          ],
        },
        {
          title: 'Connection',
          hours: 6,
          kind: 'read',
          concepts: [
            c('Link to prior knowledge', 'Attaching a new idea to something you already know, which is what makes it retrievable later.'),
          ],
        },
      ],
    },
    {
      title: 'Retention',
      subtitle: 'Make it stay',
      hours: 12,
      topics: [
        {
          title: 'Recall',
          hours: 7,
          kind: 'read',
          concepts: [
            c('Active recall', 'Retrieving from memory without the source in front of you, far stronger than rereading.'),
            c('Spaced repetition', 'Re-testing at growing intervals timed to just before you would forget.'),
          ],
        },
        {
          title: 'Explanation',
          hours: 5,
          kind: 'read',
          concepts: [
            c('Teach-back', 'Explaining the idea to someone who does not know it, which exposes exactly where your understanding is thin.'),
          ],
        },
      ],
    },
    {
      title: 'Application',
      subtitle: 'Turn reading into capability',
      hours: 10,
      topics: [
        {
          title: 'Practice',
          hours: 10,
          kind: 'build',
          concepts: [
            c('Applied note', 'A note that records what you would do differently because of this material, not what the author said.'),
            c('Synthesis piece', 'Writing a short argument that combines three sources, which proves you can use them rather than quote them.'),
          ],
        },
      ],
    },
  ],
}

export const COMM: Seed = {
  domain: 'Communication',
  phases: [
    {
      title: 'Clarity',
      subtitle: 'Say the thing',
      hours: 10,
      topics: [
        {
          title: 'Structure',
          hours: 6,
          kind: 'build',
          concepts: [
            c('Answer first', 'Lead with the conclusion, then the reasoning, because listeners decide whether to keep listening in the first sentence.'),
            c('One idea per sentence', 'Splitting long compound sentences so each carries a single claim that can be tested.'),
          ],
        },
        {
          title: 'Audience',
          hours: 4,
          kind: 'read',
          concepts: [
            c('Audience calibration', 'Choosing vocabulary, depth and framing from what the listener already knows and needs to decide.'),
          ],
        },
      ],
    },
    {
      title: 'Speaking',
      subtitle: 'Under pressure',
      hours: 10,
      topics: [
        {
          title: 'Delivery',
          hours: 6,
          kind: 'build',
          concepts: [
            c('Pace and pause', 'Slowing down and using silence instead of filler words, which reads as confidence and gives the listener time.'),
            c('Structured improvisation', 'Answering an unexpected question with point, reason, example, point, so you are never searching for words.'),
          ],
        },
        {
          title: 'Questions',
          hours: 4,
          kind: 'build',
          concepts: [
            c('Clarifying question', 'Restating what you think was asked before answering, which prevents the most common meeting failure.'),
          ],
        },
      ],
    },
    {
      title: 'Writing',
      subtitle: 'Text that gets acted on',
      hours: 10,
      topics: [
        {
          title: 'Business writing',
          hours: 5,
          kind: 'build',
          concepts: [
            c('Subject line as summary', 'Writing the subject so the reader knows the ask without opening the message.'),
            c('Single clear ask', 'One message, one decision, stated explicitly instead of buried in context.'),
          ],
        },
        {
          title: 'Persuasion',
          hours: 5,
          kind: 'build',
          concepts: [
            c('Claim, evidence, objection', 'State the claim, give the strongest evidence, then name the objection yourself before the reader does.'),
          ],
        },
      ],
    },
    {
      title: 'Practice',
      subtitle: 'Reps with feedback',
      hours: 8,
      topics: [
        {
          title: 'Drills',
          hours: 8,
          kind: 'build',
          concepts: [
            c('Recorded rep', 'Recording a two-minute explanation and reviewing it, the fastest feedback loop available alone.'),
            c('Feedback loop', 'Asking one specific question after each attempt instead of "how was it".'),
          ],
        },
      ],
    },
  ],
}

/** Generic curriculum for a goal we have no domain shape for. */
export function genericSeed(goal: string): Seed {
  const g = goal.replace(/[.!?]+$/, '')
  return {
    domain: g,
    phases: [
      {
        title: 'Orient',
        subtitle: 'Map the field before you study it',
        hours: 6,
        topics: [
          {
            title: `What ${g} is for`,
            hours: 6,
            kind: 'read',
            concepts: [
              c('Field map', `The main sub-areas of ${g} and how they connect, so new material has somewhere to attach.`),
              c('Definition of done', `A concrete, testable statement of what "I know ${g}" means for you, written before any study begins.`),
              c('Source shortlist', 'The two or three sources worth finishing, chosen over the twenty you could start.'),
            ],
          },
        ],
      },
      {
        title: 'Fundamentals',
        subtitle: 'Vocabulary and first principles',
        hours: 14,
        topics: [
          {
            title: 'Core vocabulary',
            hours: 7,
            kind: 'read',
            concepts: [
              c('Domain vocabulary', `The twenty terms in ${g} that appear in every explanation, each defined in your own words.`),
              c('First principles', `The few rules everything else in ${g} is derived from, which is what survives forgetting.`),
            ],
          },
          {
            title: 'Smallest complete unit',
            hours: 7,
            kind: 'build',
            concepts: [
              c('Smallest complete unit', `The smallest end-to-end example of ${g} that works, built by hand at least once.`),
              c('Worked example', `One example worked line by line, where you can explain every step and why it is there.`),
            ],
          },
        ],
      },
      {
        title: 'Practice',
        subtitle: 'Reps that produce skill',
        hours: 20,
        topics: [
          {
            title: 'Drills',
            hours: 10,
            kind: 'build',
            concepts: [
              c('Deliberate drill', `A repeatable exercise on the single hardest part of ${g}, not the part you already enjoy.`),
              c('Failure log', 'A record of every attempt that failed and why, which becomes the revision list.'),
            ],
          },
          {
            title: 'Project',
            hours: 10,
            kind: 'build',
            concepts: [
              c('Real artifact', `Something you built with ${g} that someone else could use or judge.`),
              c('Feedback loop', `Getting one specific critique on the artifact and acting on it, which is where skill actually moves.`),
            ],
          },
        ],
      },
      {
        title: 'Consolidate',
        subtitle: 'Make it durable',
        hours: 10,
        topics: [
          {
            title: 'Teaching and review',
            hours: 10,
            kind: 'read',
            concepts: [
              c('Teach-back', `Explaining the core of ${g} to a beginner, which exposes exactly what you only half know.`),
              c('Review schedule', 'Re-testing at growing intervals so the knowledge survives a month, not a week.'),
            ],
          },
        ],
      },
    ],
  }
}

export interface CodeChallenge {
  title: string
  prompt: string
  fn: string
  starter: string
  tests: { args: unknown[]; expected: unknown }[]
  hint: string
}

export const CODE_CHALLENGES: Record<string, CodeChallenge> = {
  'In-place two-pointer scan': {
    title: 'Reverse in place',
    prompt: 'Write reverseArray(arr) that reverses the array in place using two pointers and returns it. Do not use arr.reverse().',
    fn: 'reverseArray',
    starter: 'function reverseArray(arr) {\n  // two pointers, one from each end\n}\n',
    tests: [
      { args: [[1, 2, 3]], expected: [3, 2, 1] },
      { args: [['a', 'b']], expected: ['b', 'a'] },
      { args: [[]], expected: [] },
    ],
    hint: 'Swap arr[left] with arr[right], then move both inward until they meet.',
  },
  'Prefix sums': {
    title: 'Range sum in O(1)',
    prompt: 'Write rangeSum(arr, l, r) returning the sum of arr[l..r] inclusive. Assume it is called many times, so build a prefix array inside the call for now and return the sum.',
    fn: 'rangeSum',
    starter: 'function rangeSum(arr, l, r) {\n  // build prefix sums first\n}\n',
    tests: [
      { args: [[1, 2, 3, 4], 1, 3], expected: 9 },
      { args: [[5], 0, 0], expected: 5 },
      { args: [[2, -1, 2], 0, 2], expected: 3 },
    ],
    hint: 'prefix[i] = sum of the first i elements. Then arr[l..r] is prefix[r+1] - prefix[l].',
  },
  'Frequency counting': {
    title: 'Most frequent',
    prompt: 'Write mostFrequent(items) that returns the value appearing most often. Ties go to the value seen first.',
    fn: 'mostFrequent',
    starter: 'function mostFrequent(items) {\n  // one pass with a map\n}\n',
    tests: [
      { args: [['a', 'b', 'a']], expected: 'a' },
      { args: [[1, 2, 2, 3]], expected: 2 },
      { args: [['x']], expected: 'x' },
    ],
    hint: 'Track counts in an object, and keep a best value and best count as you go.',
  },
  'Opposite-end pointers': {
    title: 'Pair with target sum',
    prompt: 'Write hasPairSum(sortedArr, target) returning true if any two numbers add to target. Use two pointers, not nested loops.',
    fn: 'hasPairSum',
    starter: 'function hasPairSum(sortedArr, target) {\n  let l = 0, r = sortedArr.length - 1;\n  // move inward\n}\n',
    tests: [
      { args: [[1, 2, 4, 7], 9], expected: true },
      { args: [[1, 2, 4, 7], 20], expected: false },
      { args: [[-3, 0, 5], 2], expected: true },
    ],
    hint: 'If the sum is too small, move l right. If too big, move r left.',
  },
  'Fixed window': {
    title: 'Max window sum',
    prompt: 'Write maxWindowSum(arr, k) returning the largest sum of any k consecutive elements.',
    fn: 'maxWindowSum',
    starter: 'function maxWindowSum(arr, k) {\n  // slide a window of size k\n}\n',
    tests: [
      { args: [[2, 1, 5, 1, 3, 2], 3], expected: 9 },
      { args: [[1, 1, 1], 3], expected: 3 },
      { args: [[4, -2, 3], 2], expected: 2 },
    ],
    hint: 'Add the incoming element, subtract the outgoing one, and keep the best total.',
  },
  'Variable window': {
    title: 'Longest unique run',
    prompt: 'Write longestUnique(str) returning the length of the longest substring without repeating characters.',
    fn: 'longestUnique',
    starter: 'function longestUnique(str) {\n  const seen = new Set();\n  // expand right, shrink left\n}\n',
    tests: [
      { args: ['abcabcbb'], expected: 3 },
      { args: ['bbbbb'], expected: 1 },
      { args: ['pwwkew'], expected: 3 },
    ],
    hint: 'Keep a left index and a set; while the new char is in the set, delete str[left] and move left.',
  },
  'Search space invariant': {
    title: 'Binary search',
    prompt: 'Write binarySearch(arr, target) on a sorted array, returning the index or -1. Use lo/hi with the loop condition lo <= hi.',
    fn: 'binarySearch',
    starter: 'function binarySearch(arr, target) {\n  let lo = 0, hi = arr.length - 1;\n}\n',
    tests: [
      { args: [[1, 3, 5, 7], 5], expected: 2 },
      { args: [[1, 3, 5, 7], 2], expected: -1 },
      { args: [[], 1], expected: -1 },
    ],
    hint: 'Compute mid, then move lo or hi past it — never leave mid inside the next range.',
  },
  'Dummy head': {
    title: 'Remove duplicates from a list',
    prompt: 'Write dedupe(head) where each node is {value, next}. Walk the list with a dummy head and return an array of the unique values, first occurrence first.',
    fn: 'dedupe',
    starter: 'function dedupe(head) {\n  const dummy = { value: null, next: head };\n  const out = [];\n  // walk with a set\n  return out;\n}\n',
    tests: [
      { args: [null], expected: [] },
      { args: [{ value: 1, next: { value: 1, next: { value: 2, next: null } } }], expected: [1, 2] },
      { args: [{ value: 3, next: null }], expected: [3] },
    ],
    hint: 'Start at dummy.next, keep a Set of seen values, push the first time you see one.',
  },
}

/** Concepts that should be graded by running code rather than a quiz. */
export function challengeFor(conceptName: string): CodeChallenge | undefined {
  return CODE_CHALLENGES[conceptName]
}
