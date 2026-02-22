import fs from 'fs';
import Papa from 'papaparse';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const CSV_FILE = path.join(__dirname, '../Snowflake_Exam_Questions_With_Answers.csv');
const OUTPUT_FILE = path.join(__dirname, '../src/data/questions.json');

// Ensure output dir exists
const outputDir = path.dirname(OUTPUT_FILE);
if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
}

const csvContent = fs.readFileSync(CSV_FILE, 'utf8');

Papa.parse(csvContent, {
    header: true,
    skipEmptyLines: true,
    complete: (results) => {
        const questions = results.data.map((row, index) => {
            // 1. Clean Question
            // Sometimes questions have extra spaces
            const questionText = (row['Question (English)'] || row['Question'] || '').trim();

            // 2. Clean Options
            // Options are often in one cell like "A. ... \n B. ..."
            // We need to parse them.
            // The CSV seems to have "Options (English)"
            let optionsRaw = row['Options (English)'] || row['Options'] || '';

            // PRE-CLEANING: Remove "Hide Answer" and everything after it BEFORE splitting
            // This prevents "D. ..." inside comments from being seen as a new option.
            const hideIndex = optionsRaw.indexOf('Hide Answer');
            if (hideIndex !== -1) {
                optionsRaw = optionsRaw.substring(0, hideIndex);
            }

            // Split by A., B., C., D., E.
            // We look for patterns like Start of line or newline followed by [A-E].

            const options = [];
            const optionMatches = optionsRaw.split(/\n?([A-E])\.\s/);
            // The split results in ['', 'A', 'Optiontext', 'B', 'Optiontext'...]

            for (let i = 1; i < optionMatches.length; i += 2) {
                const label = optionMatches[i]; // A, B...
                let text = optionMatches[i + 1]?.trim();

                // Extra cleaning for "Hide Answer" and comments
                if (text) {
                    // Remove from "Hide Answer" onwards
                    const hideIndex = text.indexOf('Hide Answer');
                    if (hideIndex !== -1) {
                        text = text.substring(0, hideIndex).trim();
                    }
                    // Remove lines that look like meta info if they survived
                    text = text.split('\n').filter(line => {
                        const l = line.trim();
                        return !l.startsWith('by ') &&
                            !l.startsWith('Comments') &&
                            !l.startsWith('Selected Answer:') &&
                            !l.startsWith('upvoted') &&
                            !l.startsWith('Suggested Answer:') &&
                            !l.startsWith('Community vote') &&
                            !l.startsWith('') &&
                            !l.startsWith('Actual exam question');
                    }).join('\n').trim();

                    if (label && text) {
                        options.push(`${label}. ${text}`);
                    }
                }
            }

            // Fallback if regex split didn't work (maybe comma separated?)
            if (options.length === 0 && optionsRaw) {
                options.push(optionsRaw);
            }

            // 3. Clean Correct Answer
            let correctAnswerRaw = (row['Correct Answer'] || '').trim();

            // Extract the letters at the start
            const answerMatch = correctAnswerRaw.match(/^([A-E]((,\s?|)[A-E])*)/);
            let validAnswer = answerMatch ? answerMatch[0] : correctAnswerRaw;

            // Split into array
            let correctAnswers = [];
            if (validAnswer.includes(',')) {
                correctAnswers = validAnswer.split(',').map(a => a.trim());
            } else {
                // Handle "AD", "ABC" cases (concatenated without comma)
                // But be careful not to split "A" into ["A"] (which is fine)
                // or invalid stuff.
                const clean = validAnswer.replace(/[^A-E]/g, '');
                if (clean.length > 1) {
                    correctAnswers = clean.split('');
                } else {
                    correctAnswers = [clean];
                }
            }

            // 4. Special Handling for "(Choose two.)" or multi-answer requirements
            // The user says answers might be in comments if implicit.
            const isMultiMsg = questionText.toLowerCase().includes('choose two');

            if (isMultiMsg && correctAnswers.length < 2) {
                // Look into the raw options text (before cleaning) for "Selected Answer" or similar
                // Re-get optionsRaw from row since we might have cleaned it? 
                // Ah, we truncated optionsRaw in step 2. We need the FULL text to find hidden answers.
                const fullOptionsText = row['Options (English)'] || row['Options'] || '';

                // Pattern: "Selected Answer: BD" or "Selected Answer: B, D" or "Suggested Answer:..."
                // Also "Community vote distribution ... B (..%) D (..%)" - harder.
                // Let's look for "Selected Answer: ..." which seems common in the CSV snippet.

                const commentMatch = fullOptionsText.match(/(?:Selected Answer|Suggested Answer|Correct Answer):\s*([A-E,\s]+)/i);
                if (commentMatch) {
                    const commentAnswerRaw = commentMatch[1].toUpperCase();
                    // Parse this raw string ("A, C" or "AC" or "A B")
                    const commentClean = commentAnswerRaw.replace(/[^A-E]/g, '');
                    if (commentClean.length >= 2) {
                        correctAnswers = commentClean.split('');
                        console.log(`Updated ID ${row['ID']}: extracted ${correctAnswers.join(',')} from comments.`);
                    }
                }
            }

            // 5. Determine Type
            // Force 'multiple' if question text says so, even if we only found 1 answer? 
            // No, that breaks validation. 
            // But we should use 'multiple' if correctAnswers > 1 OR text implies it (so UI uses checkboxes).
            // If we only have 1 correct answer but it's "Choose two", user can't win if we require 2.
            // So let's rely on correctAnswers length mostly, but if 'isMultiMsg' is true, maybe type should be 'multiple' 
            // and we just hope we found the answers? 
            // User requirement: "si una card tiene 2 respuestas las opciones sean un checklist".
            // Implication: Type comes from ANSWER COUNT.
            // But if we missed parsing the answer, we fail.

            // MANUAL PATCHES for known missing data
            if (row['ID'] == '1010' && !correctAnswers.includes('E')) {
                correctAnswers.push('E');
                console.log('Patched ID 1010: Added E to correct answers.');
            }

            const type = (correctAnswers.length > 1 || isMultiMsg) ? 'multiple' : 'single';

            // Filter out empty "Hide Answer" if it got into options
            // (Should be handled by pre-cleaning but double check)

            return {
                id: parseInt(row['ID']) || index + 1,
                question: questionText,
                options: options,
                correctAnswers: correctAnswers,
                type: type,
                originalAnswer: correctAnswerRaw // debug
            };
        }).filter(q => q.question && q.options.length > 0);

        console.log(`Parsed ${questions.length} questions.`);

        fs.writeFileSync(OUTPUT_FILE, JSON.stringify(questions, null, 2));
        console.log(`Saved to ${OUTPUT_FILE}`);
    }
});
