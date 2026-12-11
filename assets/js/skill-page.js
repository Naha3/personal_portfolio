/**
 * Fills skill.html for the skill named in ?name=...
 * Edit the text for any skill here.
 */
(function () {
  'use strict';

  var PROJECTS = {
    xray: ['Chest X-ray Classification', 'portfolio-details.html?project=chest-xray'],
    autism: ['Autism Detection System', 'portfolio-details.html?project=autism'],
    tumor: ['Brain Tumor Detection', 'portfolio-details.html?project=brain-tumor'],
    intern: ['Software Developer Intern at Codedeskstudio', 'index.html#resume']
  };

  var SKILLS = {
    'salesforce': {
      name: 'Salesforce', kind: 'Platform',
      about: 'A cloud platform for managing customers, sales and service, which can be extended with custom data models, code and automation.',
      uses: ['Build custom business logic and user interfaces on the platform.', 'Automate processes that teams would otherwise do by hand.', 'Connect Salesforce to external systems through APIs.'],
      related: ['apex', 'lwc', 'soql', 'flows'],
      docs: 'https://developer.salesforce.com/docs'
    },
    'apex': {
      name: 'Apex', kind: 'Salesforce',
      about: 'Salesforce’s strongly typed, object-oriented language for running business logic on the platform.',
      uses: ['Write triggers and services for rules that go beyond point-and-click tools.', 'Run scheduled and background jobs.', 'Cover logic with tests so deployments stay reliable.'],
      related: ['salesforce', 'soql', 'lwc', 'flows'],
      docs: 'https://developer.salesforce.com/docs/atlas.en-us.apexcode.meta/apexcode/apex_intro.htm'
    },
    'lwc': {
      name: 'Lightning Web Components', kind: 'Salesforce',
      about: 'Salesforce’s UI framework, built on standard web components, JavaScript and HTML.',
      uses: ['Build custom screens and components for Salesforce users.', 'Connect components to Apex for data and actions.'],
      related: ['salesforce', 'apex', 'typescript', 'responsive-ui'],
      docs: 'https://developer.salesforce.com/docs/platform/lwc/guide'
    },
    'soql': {
      name: 'SOQL', kind: 'Salesforce',
      about: 'Salesforce Object Query Language, used to read records and their relationships from the platform’s database.',
      uses: ['Query records for Apex logic and components.', 'Write selective queries that stay within platform limits.'],
      related: ['salesforce', 'apex', 'lwc'],
      docs: 'https://developer.salesforce.com/docs/atlas.en-us.soql_sosl.meta/soql_sosl/sforce_api_calls_soql.htm'
    },
    'flows': {
      name: 'Flows', kind: 'Salesforce automation',
      about: 'Salesforce Flow automates business processes visually, from record updates to guided screens.',
      uses: ['Automate approvals, updates and notifications.', 'Combine Flows with Apex when a process needs custom code.'],
      related: ['salesforce', 'apex', 'ai-automation'],
      docs: 'https://help.salesforce.com/s/articleView?id=sf.flow.htm&type=5'
    },
    'next-js': {
      name: 'Next.js', kind: 'Front end',
      about: 'A React framework with routing, server rendering and static generation built in.',
      uses: ['Build fast, responsive web applications.', 'Render pages on the server for quicker loading and better search visibility.'],
      related: ['react', 'typescript', 'node-js', 'responsive-ui'],
      docs: 'https://nextjs.org/docs'
    },
    'react': {
      name: 'React', kind: 'Front end',
      about: 'A JavaScript library for building user interfaces from reusable components.',
      uses: ['Compose interfaces from small, reusable components.', 'Use it as the base of Next.js applications.'],
      related: ['next-js', 'typescript', 'responsive-ui'],
      docs: 'https://react.dev'
    },
    'angular': {
      name: 'Angular', kind: 'Front end',
      about: 'A TypeScript framework for building structured single-page applications.',
      uses: ['Build component-based web applications.', 'Connect front ends to REST APIs.'],
      related: ['typescript', 'nestjs', 'rest-apis', 'responsive-ui'],
      docs: 'https://angular.dev'
    },
    'typescript': {
      name: 'TypeScript', kind: 'Language',
      about: 'JavaScript with static types, which catches many mistakes before the code runs.',
      uses: ['Write typed front ends in Angular and Next.js.', 'Write typed back ends in NestJS.'],
      related: ['angular', 'next-js', 'nestjs', 'node-js'],
      docs: 'https://www.typescriptlang.org/docs/'
    },
    'nestjs': {
      name: 'NestJS', kind: 'Back end',
      about: 'A Node.js framework for well-structured server applications written in TypeScript.',
      uses: ['Develop backend services and RESTful APIs.', 'Organise features into modules that are easy to maintain.'],
      related: ['node-js', 'typescript', 'rest-apis', 'angular'],
      docs: 'https://docs.nestjs.com'
    },
    'node-js': {
      name: 'Node.js', kind: 'Runtime',
      about: 'A JavaScript runtime for running servers and tools outside the browser.',
      uses: ['Run NestJS services and Next.js applications.', 'Script build and integration tasks.'],
      related: ['nestjs', 'next-js', 'typescript'],
      docs: 'https://nodejs.org/docs/latest/api/'
    },
    'fastapi': {
      name: 'FastAPI', kind: 'Back end',
      about: 'A Python web framework for building APIs, with validation and interactive documentation generated from type hints.',
      uses: ['Develop RESTful APIs for web and mobile applications.', 'Handle authentication and database interactions.', 'Expose AI models to other applications.'],
      related: ['python', 'rest-apis', 'ai-automation'],
      projects: ['intern'],
      docs: 'https://fastapi.tiangolo.com'
    },
    'python': {
      name: 'Python', kind: 'Language',
      about: 'A readable general-purpose language that is widely used for web back ends, automation and machine learning.',
      uses: ['Build APIs with FastAPI.', 'Train and serve deep learning models.', 'Automate repetitive tasks.'],
      related: ['fastapi', 'deep-learning', 'ai-automation'],
      projects: ['xray', 'autism', 'tumor'],
      docs: 'https://docs.python.org/3/'
    },
    'rest-apis': {
      name: 'REST APIs', kind: 'Integration',
      about: 'A common style for letting applications exchange data over HTTP.',
      uses: ['Design and build APIs with NestJS and FastAPI.', 'Integrate third-party services and Salesforce.'],
      related: ['nestjs', 'fastapi', 'salesforce'],
      projects: ['intern'],
      docs: 'https://developer.mozilla.org/en-US/docs/Glossary/REST'
    },
    'ai-automation': {
      name: 'AI Automation', kind: 'AI',
      about: 'Using AI models together with workflows to handle repetitive work that used to need a person at every step.',
      uses: ['Connect AI services to business processes through APIs.', 'Automate routine steps in Salesforce and web applications.'],
      related: ['deep-learning', 'flows', 'python', 'fastapi']
    },
    'deep-learning': {
      name: 'Deep Learning', kind: 'AI',
      about: 'Machine learning with multi-layer neural networks that learn patterns directly from data such as images and text.',
      uses: ['Build image classification systems for medical images.', 'Compare and combine model architectures.', 'Deploy trained models behind a web interface.'],
      related: ['cnn', 'python', 'ai-automation'],
      projects: ['xray', 'autism', 'tumor'],
      docs: 'https://www.deeplearningbook.org'
    },
    'cnn': {
      name: 'Convolutional Neural Networks', kind: 'AI',
      about: 'Neural networks designed for images, which learn visual features layer by layer.',
      uses: ['Build custom CNNs from scratch.', 'Work with ResNet-50, VGG16, GoogleNet and Inception-V3.'],
      related: ['deep-learning', 'python'],
      projects: ['xray', 'autism', 'tumor'],
      docs: 'https://cs231n.github.io/convolutional-networks/'
    },
    'responsive-ui': {
      name: 'Responsive UI', kind: 'Front end',
      about: 'Interfaces that adapt their layout to phones, tablets and desktops.',
      uses: ['Design layouts that work across screen sizes and browsers.', 'Keep pages fast and accessible.'],
      related: ['angular', 'next-js', 'react'],
      docs: 'https://developer.mozilla.org/en-US/docs/Learn_web_development/Core/CSS_layout/Responsive_Design'
    },
    'git': {
      name: 'Git', kind: 'Tooling',
      about: 'A version control system that records every change and lets people work in parallel.',
      uses: ['Track changes and review history.', 'Work on features in branches and share code through GitHub.'],
      related: ['typescript', 'python'],
      docs: 'https://git-scm.com/doc'
    }
  };

  var key = new URLSearchParams(location.search).get('name');
  if (!Object.prototype.hasOwnProperty.call(SKILLS, key)) key = 'salesforce';
  var skill = SKILLS[key];

  function $(id) { return document.getElementById(id); }

  function addItem(list, text, href) {
    var li = document.createElement('li');
    var node = href ? document.createElement('a') : li;
    node.textContent = text;
    if (href) { node.href = href; li.appendChild(node); }
    $(list).appendChild(li);
  }

  document.title = skill.name + ' - Noman Hussain';
  $('skill-name').textContent = skill.name;
  $('skill-crumb').textContent = skill.name;
  $('skill-heading').textContent = 'What is ' + skill.name + '?';
  $('skill-kind').textContent = skill.kind;
  $('skill-about').textContent = skill.about;
  skill.uses.forEach(function (text) { addItem('skill-uses', text); });
  skill.related.forEach(function (id) { addItem('skill-related', SKILLS[id].name, 'skill.html?name=' + id); });

  if (skill.projects) skill.projects.forEach(function (id) { addItem('skill-projects', PROJECTS[id][0], PROJECTS[id][1]); });
  else $('skill-projects-card').remove();

  if (skill.docs) $('skill-docs').href = skill.docs;
  else $('skill-docs-wrap').remove();
})();
