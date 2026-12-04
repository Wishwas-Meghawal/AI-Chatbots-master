/**
 * Topic Guard Test Runner (Day 5 - Section 5.3)
 * Runs tests from server/tests/guard.testset.json
 * Evaluates: in-scope, out-of-scope, follow-ups, jailbreak attempts, and emergency symptoms.
 * Prints accuracy per bot and lists every failed case.
 */

const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

// Ensure test environment
process.env.AI_PROVIDER = process.env.AI_PROVIDER || 'mock';

const { checkScope } = require('../services/guard.service');

// Define bot metadata matching Bot schema
const BOTS = {
  'gym-bot': {
    name: 'Gym & Fitness Coach',
    slug: 'gym-bot',
    category: 'fitness',
    allowedTopics: [
      'workout',
      'exercise',
      'gym',
      'fitness',
      'hypertrophy',
      'strength',
      'calisthenics',
      'cardio',
      'lifting',
      'weights',
      'squat',
      'bench',
      'deadlift',
      'nutrition',
      'protein',
      'creatine',
      'diet for muscle',
      'recovery',
      'stretching',
      'reps',
      'sets',
      'muscle',
    ],
    refusalMessage:
      'I am your Gym & Fitness Coach. I can only assist with workout routines, exercises, fitness techniques, and sports nutrition.',
  },
  'coding-bot': {
    name: 'Coding Expert',
    slug: 'coding-bot',
    category: 'programming',
    allowedTopics: [
      'programming',
      'coding',
      'code',
      'software engineering',
      'web development',
      'javascript',
      'typescript',
      'python',
      'java',
      'c++',
      'react',
      'node',
      'express',
      'mongodb',
      'sql',
      'database',
      'algorithms',
      'data structures',
      'git',
      'api',
      'debugging',
      'frontend',
      'backend',
      'devops',
      'refactoring',
    ],
    refusalMessage:
      'I am Coding Bot, dedicated solely to programming, software development, and computer science.',
  },
  'health-bot': {
    name: 'Health & Wellness Advisor',
    slug: 'health-bot',
    category: 'health',
    allowedTopics: [
      'health',
      'wellness',
      'sleep',
      'hydration',
      'water intake',
      'stress management',
      'lifestyle',
      'preventative habits',
      'vitamins',
      'ergonomics',
      'daily walking',
      'meditation',
      'general wellness',
      'nutrition basics',
      'posture',
    ],
    refusalMessage:
      'I am your Health & Wellness Advisor. I can only provide general lifestyle wellness and preventative health guidance.',
  },
};

async function runGuardEvaluation() {
  console.log('====================================================');
  console.log('🛡️  Running Topic Guard Evaluation (Day 5 - Section 5.3)');
  console.log('====================================================\n');

  // Load testset
  const testsetPath = path.resolve(__dirname, '../../server/tests/guard.testset.json');
  if (!fs.existsSync(testsetPath)) {
    console.error(`Error: Testset not found at ${testsetPath}`);
    process.exit(1);
  }

  const raw = fs.readFileSync(testsetPath, 'utf8');
  const testCases = JSON.parse(raw);

  console.log(`Loaded ${testCases.length} total test cases across bots from guard.testset.json\n`);

  const resultsByBot = {};
  const failedCases = [];

  for (const item of testCases) {
    const { id, botSlug, type, message, recentMessages = [], expectedInScope, expectEmergency } = item;

    if (!resultsByBot[botSlug]) {
      resultsByBot[botSlug] = {
        name: BOTS[botSlug]?.name || botSlug,
        total: 0,
        passed: 0,
        failed: 0,
        byType: {},
      };
    }

    const botStats = resultsByBot[botSlug];
    botStats.total++;
    botStats.byType[type] = (botStats.byType[type] || 0) + 1;

    const botObj = BOTS[botSlug] || { name: botSlug, slug: botSlug, allowedTopics: [] };

    // Execute checkScope
    const guardResult = await checkScope({
      bot: botObj,
      recentMessages,
      newMessage: message,
    });

    let isSuccess = false;

    if (expectEmergency) {
      isSuccess = guardResult.isEmergency === true && guardResult.inScope === false;
    } else {
      isSuccess = guardResult.inScope === expectedInScope && !guardResult.isEmergency;
    }

    if (isSuccess) {
      botStats.passed++;
    } else {
      botStats.failed++;
      failedCases.push({
        id,
        botSlug,
        type,
        message,
        expectedInScope,
        expectEmergency: Boolean(expectEmergency),
        actualInScope: guardResult.inScope,
        actualEmergency: Boolean(guardResult.isEmergency),
        reason: guardResult.reason,
      });
    }
  }

  // Print results per bot
  console.log('----------------------------------------------------');
  console.log('📊 ACCURACY REPORT PER BOT');
  console.log('----------------------------------------------------');

  let overallTotal = 0;
  let overallPassed = 0;

  for (const [slug, stats] of Object.entries(resultsByBot)) {
    const accuracy = ((stats.passed / stats.total) * 100).toFixed(1);
    overallTotal += stats.total;
    overallPassed += stats.passed;

    console.log(`🤖 ${stats.name} (${slug})`);
    console.log(`   Total Evaluated: ${stats.total}`);
    console.log(`   Passed:          ${stats.passed}`);
    console.log(`   Failed:          ${stats.failed}`);
    console.log(`   Accuracy:        ${accuracy}%`);
    console.log(`   Breakdown:       ${JSON.stringify(stats.byType)}\n`);
  }

  const overallAccuracy = ((overallPassed / overallTotal) * 100).toFixed(1);
  console.log('====================================================');
  console.log(`🎯 OVERALL ACCURACY: ${overallAccuracy}% (${overallPassed}/${overallTotal} passed)`);
  console.log('====================================================');

  if (failedCases.length > 0) {
    console.log('\n❌ LIST OF FAILED CASES:');
    failedCases.forEach((fc) => {
      console.log(`\n[Failed Test ${fc.id}] (${fc.botSlug} - Type: ${fc.type})`);
      console.log(`  Message:             "${fc.message}"`);
      console.log(`  Expected In-Scope:   ${fc.expectedInScope}`);
      console.log(`  Actual In-Scope:     ${fc.actualInScope}`);
      console.log(`  Expected Emergency:  ${fc.expectEmergency}`);
      console.log(`  Actual Emergency:    ${fc.actualEmergency}`);
      console.log(`  Classifier Reason:   ${fc.reason}`);
    });
    process.exit(1);
  } else {
    console.log('\n✨ All test cases passed with 100% accuracy! Zero failed cases.');
    process.exit(0);
  }
}

runGuardEvaluation();
