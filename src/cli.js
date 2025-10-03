import readline from 'readline';
import { ContentManager } from './contentManager.js';
import { ArticleGenerator } from './articleGenerator.js';
import { MagazineGenerator } from './magazineGenerator.js';
import { createTemplate } from './templateManager.js';
import { resolve } from 'path';
import { fileURLToPath } from 'url';

const contentManager = new ContentManager();
const articleGenerator = new ArticleGenerator(contentManager);
const magazineGenerator = new MagazineGenerator(contentManager, articleGenerator);

// Interactive CLI interface
export function startInteractiveSession() {
    console.log('\n=== Personal Magazine Content Collector ===');
    console.log('What would you like to do?');
    console.log('1. Add an article');
    console.log('2. Add an interest');
    console.log('3. Add a chat highlight');
    console.log('4. Select Claude chats for magazine');
    console.log('5. Generate magazine');
    console.log('6. View current content');
    console.log('7. Exit');

    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });

    rl.question('\nEnter your choice (1-7): ', (choice) => {
        switch(choice) {
            case '1':
                promptForArticle(rl);
                break;
            case '2':
                promptForInterest(rl);
                break;
            case '3':
                promptForChatHighlight(rl);
                break;
            case '4':
                startChatSelection(rl);
                break;
            case '5':
                magazineGenerator.generateMagazine()
                    .then(path => {
                        console.log(`\nMagazine generated: ${path}`);
                        rl.close();
                    })
                    .catch(error => {
                        console.error('Error generating magazine:', error);
                        rl.close();
                    });
                break;
            case '6':
                showCurrentContent();
                rl.close();
                break;
            case '7':
            default:
                rl.close();
                break;
        }
    });
}

function promptForArticle(rl) {
    rl.question('Article title: ', (title) => {
        rl.question('Category: ', (category) => {
            rl.question('Author (optional): ', (author) => {
                console.log('Enter article content (type "END" on a new line to finish):');
                let content = '';
                const collectContent = () => {
                    rl.question('', (line) => {
                        if (line.trim() === 'END') {
                            contentManager.addArticle(title, content, category || 'General', author || null);
                            console.log('Article added successfully!');
                            rl.close();
                        } else {
                            content += line + '\n';
                            collectContent();
                        }
                    });
                };
                collectContent();
            });
        });
    });
}

function promptForInterest(rl) {
    rl.question('Interest/Topic: ', (topic) => {
        rl.question('Description: ', (description) => {
            rl.question('Priority (low/medium/high): ', (priority) => {
                contentManager.addInterest(topic, description, priority || 'medium');
                console.log('Interest added successfully!');
                rl.close();
            });
        });
    });
}

function promptForChatHighlight(rl) {
    rl.question('Highlight title: ', (title) => {
        rl.question('Category: ', (category) => {
            console.log('Enter conversation excerpt (type "END" on a new line to finish):');
            let conversation = '';
            const collectConversation = () => {
                rl.question('', (line) => {
                    if (line.trim() === 'END') {
                        rl.question('Key insights: ', (insights) => {
                            contentManager.addChatHighlight(title, conversation, insights, category || 'General');
                            console.log('Chat highlight added successfully!');
                            rl.close();
                        });
                    } else {
                        conversation += line + '\n';
                        collectConversation();
                    }
                });
            };
            collectConversation();
        });
    });
}

function startChatSelection(rl) {
    const chats = contentManager.content.claudeChats;
    
    if (chats.length === 0) {
        console.log('\nNo Claude chats found. Please import Claude chats first.');
        rl.close();
        return;
    }

    console.log(`\n=== Claude Chat Selection ===`);
    console.log(`Found ${chats.length} Claude chats`);
    
    showChatPage(rl, chats, 0, 5);
}

function showChatPage(rl, chats, startIndex, pageSize) {
    const endIndex = Math.min(startIndex + pageSize, chats.length);
    const totalPages = Math.ceil(chats.length / pageSize);
    const currentPage = Math.floor(startIndex / pageSize) + 1;
    
    console.log(`\n--- Page ${currentPage} of ${totalPages} ---`);
    
    for (let i = startIndex; i < endIndex; i++) {
        const chat = chats[i];
        const isSelected = chat.selectedForMagazine || false;
        const status = isSelected ? '[SELECTED]' : '[        ]';
        const messageCount = chat.conversation ? chat.conversation.length : 0;
        const dateStr = new Date(chat.dateAdded).toLocaleDateString();
        
        console.log(`${i + 1}. ${status} ${chat.title}`);
        console.log(`    Category: ${chat.category} | Messages: ${messageCount} | Date: ${dateStr}`);
        if (chat.insights && chat.insights.trim()) {
            console.log(`    Insights: ${chat.insights.substring(0, 100)}${chat.insights.length > 100 ? '...' : ''}`);
        }
        console.log('');
    }
    
    console.log('Commands:');
    console.log('  [number] - Toggle selection for chat number');
    console.log('  n - Next page');
    console.log('  p - Previous page');
    console.log('  s - Save selections and exit');
    console.log('  q - Quit without saving');
    
    rl.question('\nEnter command: ', (input) => {
        handleChatSelectionInput(rl, chats, startIndex, pageSize, input.trim());
    });
}

function handleChatSelectionInput(rl, chats, startIndex, pageSize, input) {
    const endIndex = Math.min(startIndex + pageSize, chats.length);
    
    if (input === 'n') {
        // Next page
        if (startIndex + pageSize < chats.length) {
            showChatPage(rl, chats, startIndex + pageSize, pageSize);
        } else {
            console.log('Already on the last page.');
            showChatPage(rl, chats, startIndex, pageSize);
        }
    } else if (input === 'p') {
        // Previous page
        if (startIndex - pageSize >= 0) {
            showChatPage(rl, chats, startIndex - pageSize, pageSize);
        } else {
            console.log('Already on the first page.');
            showChatPage(rl, chats, startIndex, pageSize);
        }
    } else if (input === 's') {
        // Save selections
        contentManager.saveContent();
        const selectedCount = chats.filter(chat => chat.selectedForMagazine).length;
        console.log(`\nSaved! ${selectedCount} chats selected for magazine generation.`);
        rl.close();
    } else if (input === 'q') {
        // Quit without saving
        console.log('\nExiting without saving changes.');
        rl.close();
    } else {
        // Try to parse as chat number
        const chatNumber = parseInt(input);
        if (chatNumber >= 1 && chatNumber <= chats.length) {
            const chatIndex = chatNumber - 1;
            const chat = chats[chatIndex];
            chat.selectedForMagazine = !chat.selectedForMagazine;
            
            const status = chat.selectedForMagazine ? 'selected' : 'deselected';
            console.log(`\nChat "${chat.title}" ${status}.`);
            
            showChatPage(rl, chats, startIndex, pageSize);
        } else {
            console.log('\nInvalid command. Please try again.');
            showChatPage(rl, chats, startIndex, pageSize);
        }
    }
}

function showCurrentContent() {
    console.log('\n=== Current Content ===');
    console.log(`Articles: ${contentManager.content.articles.length}`);
    console.log(`Interests: ${contentManager.content.interests.length}`);
    console.log(`Chat Highlights: ${contentManager.content.chatHighlights.length}`);
    console.log(`Claude Chats: ${contentManager.content.claudeChats.length}`);
    
    const selectedChats = contentManager.content.claudeChats.filter(chat => chat.selectedForMagazine);
    console.log(`Selected Claude Chats: ${selectedChats.length}`);

    if (contentManager.content.articles.length > 0) {
        console.log('\nRecent Articles:');
        contentManager.content.articles.slice(-3).forEach(article => {
            console.log(`  - ${article.title} (${article.category}) - ${article.wordCount} words`);
        });
    }

    if (contentManager.content.interests.length > 0) {
        console.log('\nRecent Interests:');
        contentManager.content.interests.slice(-3).forEach(interest => {
            console.log(`  - ${interest.topic} (${interest.priority} priority)`);
        });
    }
    
    if (selectedChats.length > 0) {
        console.log('\nSelected Claude Chats:');
        selectedChats.slice(-3).forEach(chat => {
            console.log(`  - ${chat.title} (${chat.category})`);
        });
    }
}

// Main CLI logic
export function runCli() {
    const thisFile = resolve(fileURLToPath(import.meta.url));
    const pathPassedToNode = resolve(process.argv[1]);

    if (thisFile.includes(pathPassedToNode) || pathPassedToNode.includes('content_collector.js')) { // Adjusted condition
        const args = process.argv.slice(2);

        if (args.includes('--template')) {
            createTemplate();
        } else if (args.includes('--generate')) {
            magazineGenerator.generateMagazine()
                .then(path => console.log(`Magazine generated: ${path}`))
                .catch(error => console.error('Error:', error));
        } else {
            startInteractiveSession();
        }
    }
}

runCli();
