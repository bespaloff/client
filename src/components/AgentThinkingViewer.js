import React, { useState, useEffect, useRef } from 'react';
import { agentAPI } from '../services/api';
import './AgentThinkingViewer.css';

const AgentThinkingViewer = ({ sessionId, memoSections = [], onSectionsUpdate }) => {
  const [messages, setMessages] = useState([]);
  const [status, setStatus] = useState(null);
  const [pendingQuestions, setPendingQuestions] = useState([]);
  const [userAnswer, setUserAnswer] = useState('');
  const [isPolling, setIsPolling] = useState(true);
  const [showPlan, setShowPlan] = useState(false);
  const messagesEndRef = useRef(null);
  const lastSequenceRef = useRef(-1); // Use ref to avoid recreating polling interval

  // Auto-scroll to bottom when messages update or questions appear
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, pendingQuestions]);

  // Poll for updates
  useEffect(() => {
    if (!sessionId || !isPolling) return;

    const pollInterval = setInterval(async () => {
      try {
        // Get session status
        const statusData = await agentAPI.getSessionStatus(sessionId);
        
        // Only update status if it actually changed
        setStatus(prevStatus => {
          if (JSON.stringify(prevStatus) !== JSON.stringify(statusData)) {
            return statusData;
          }
          return prevStatus;
        });

        // If completed or failed, stop polling
        if (statusData.status === 'completed' || statusData.status === 'failed') {
          setIsPolling(false);
        }

        // Update parent component with new sections if they changed
        if (statusData.memo && statusData.memo.sections && onSectionsUpdate) {
          let sections = statusData.memo.sections;
          if (typeof sections === 'string') {
            sections = JSON.parse(sections);
          }
          onSectionsUpdate(sections);
        }

        // Get new messages using ref (doesn't cause rerender)
        const messagesData = await agentAPI.getSessionMessages(sessionId, lastSequenceRef.current);
        if (messagesData.messages.length > 0) {
          setMessages(prev => [...prev, ...messagesData.messages]);
          const maxSeq = Math.max(...messagesData.messages.map(m => m.sequence));
          lastSequenceRef.current = maxSeq;
        }

        // Get pending questions
        if (statusData.status === 'awaiting_user') {
          const questionsData = await agentAPI.getPendingQuestions(sessionId);
          
          // Only update questions if they actually changed
          setPendingQuestions(prevQuestions => {
            if (JSON.stringify(prevQuestions) !== JSON.stringify(questionsData.questions)) {
              return questionsData.questions;
            }
            return prevQuestions;
          });
        }
      } catch (error) {
        console.error('Error polling agent status:', error);
      }
    }, 2000); // Poll every 2 seconds

    return () => clearInterval(pollInterval);
  }, [sessionId, isPolling, onSectionsUpdate]);

  const handleAnswerQuestion = async (e) => {
    e?.preventDefault();
    
    if (!userAnswer.trim() || pendingQuestions.length === 0) return;

    const currentQuestion = pendingQuestions[0]; // Answer the first pending question

    try {
      await agentAPI.answerQuestion(currentQuestion.id, userAnswer);
      setPendingQuestions(prev => prev.filter(q => q.id !== currentQuestion.id));
      setUserAnswer(''); // Clear input
      setIsPolling(true); // Resume polling
    } catch (error) {
      console.error('Error answering question:', error);
      alert('Failed to submit answer');
    }
  };

  // Helper to get emoji for message category
  const getCategoryEmoji = (category) => {
    const emojiMap = {
      'thinking': '💭',
      'progress': '🔄',
      'success': '✅',
      'warning': '⚠️',
      'error': '❌',
      'info': 'ℹ️'
    };
    return emojiMap[category] || '💬';
  };

  // Group messages by context to find pairs
  const groupMessages = () => {
    const grouped = [];
    let i = 0;
    
    console.log('[AgentThinkingViewer] Grouping messages, total:', messages.length);
    
    while (i < messages.length) {
      const msg = messages[i];
      
      // Check if next message is a tool response for this assistant message
      const nextMsg = messages[i + 1];
      const isToolPair = msg.role === 'assistant' && 
                         msg.toolCalls && 
                         msg.toolCalls.length > 0 &&
                         nextMsg && 
                         nextMsg.role === 'tool';
      
      if (isToolPair) {
        const toolName = msg.toolCalls[0].function.name;
        console.log('[AgentThinkingViewer] Found tool pair:', toolName);
        
        // Group assistant + tool as a pair
        grouped.push({
          type: 'tool-pair',
          assistant: msg,
          tool: nextMsg,
          toolName: toolName
        });
        i += 2;
      } else {
        console.log('[AgentThinkingViewer] Single message:', msg.role);
        // Single message
        grouped.push({
          type: 'single',
          message: msg
        });
        i++;
      }
    }
    
    console.log('[AgentThinkingViewer] Grouped into', grouped.length, 'items');
    return grouped;
  };

  const renderMessage = (group, index) => {
    if (group.type === 'single') {
      return renderSingleMessage(group.message, index);
    } else {
      return renderToolPairMessage(group, index);
    }
  };

  // Component for system message
  const SystemMessage = ({ message }) => {
    const [expanded, setExpanded] = useState(false);
    return (
      <div className="message-humanized system-msg">
        <div 
          className="message-summary"
          onClick={() => setExpanded(!expanded)}
          style={{ cursor: 'pointer' }}
        >
          <span className="message-icon">⚙️</span>
          <span className="message-text">The Persona is set</span>
          <span className="expand-icon">{expanded ? '▼' : '▶'}</span>
        </div>
        {expanded && (
          <div className="message-details">
            <pre>{message.content}</pre>
          </div>
        )}
      </div>
    );
  };

  // Component for user message
  const UserMessage = ({ message }) => {
    const [expanded, setExpanded] = useState(false);
    return (
      <div className="message-humanized user-msg">
        <div 
          className="message-summary"
          onClick={() => setExpanded(!expanded)}
          style={{ cursor: 'pointer' }}
        >
          <span className="message-icon">👤</span>
          <span className="message-text">The task for agent is to draft memo, see details</span>
          <span className="expand-icon">{expanded ? '▼' : '▶'}</span>
        </div>
        {expanded && (
          <div className="message-details">
            <pre>{message.content}</pre>
          </div>
        )}
      </div>
    );
  };

  // Component for plan message
  const PlanMessage = ({ assistant }) => {
    const [showRaw, setShowRaw] = useState(false);
    
    try {
      // toolCalls is already parsed by Sequelize, arguments might be string or object
      const toolCall = assistant.toolCalls[0];
      const toolArgs = typeof toolCall.function.arguments === 'string' 
        ? JSON.parse(toolCall.function.arguments)
        : toolCall.function.arguments;
      
      return (
        <div className="message-humanized plan-msg">
          <div className="plan-header">
            <span className="message-icon">📋</span>
            <span className="message-text">I created a plan</span>
            <button 
              className="toggle-raw-btn"
              onClick={() => setShowRaw(!showRaw)}
            >
              {showRaw ? 'Hide' : 'Show'} Raw Data
            </button>
          </div>
          {showRaw ? (
            <div className="raw-data">
              <pre>{JSON.stringify(toolArgs, null, 2)}</pre>
            </div>
          ) : (
            <div className="plan-content">
              <p><strong>Strategy:</strong> {toolArgs.overall_strategy}</p>
              <div className="sections-plan">
                {toolArgs.sections && toolArgs.sections.map(s => (
                  <div key={s.sectionId} className="section-plan">
                    <span className="section-order">{s.order}</span>
                    <span className="section-id">{s.sectionId}</span>
                    <span className="section-approach">{s.approach}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      );
    } catch (error) {
      console.error('Error parsing plan message:', error, assistant);
      return (
        <div className="message-humanized error-msg">
          <span className="message-icon">⚠️</span>
          <span className="message-text">Error displaying plan</span>
        </div>
      );
    }
  };

  // Component for search documents message
  const SearchMessage = ({ assistant, tool }) => {
    const [showResults, setShowResults] = useState(false);
    
    try {
      // Parse tool result (content is stored as string)
      const toolResult = tool.content ? (typeof tool.content === 'string' ? JSON.parse(tool.content) : tool.content) : {};
      const docCount = toolResult.results?.length || 0;
      
      return (
        <div className="message-humanized search-msg">
          <div 
            className="message-summary"
            onClick={() => setShowResults(!showResults)}
            style={{ cursor: 'pointer' }}
          >
            <span className="message-icon">🔍</span>
            <span className="message-text">Sub-agent found {docCount} chunks from doc{docCount !== 1 ? 's' : ''}</span>
            <span className="expand-icon">{showResults ? '▼' : '▶'}</span>
          </div>
          {showResults && (
            <div className="search-results">
              <pre>{JSON.stringify(toolResult, null, 2)}</pre>
            </div>
          )}
        </div>
      );
    } catch (error) {
      console.error('Error parsing search results:', error, tool);
      return (
        <div className="message-humanized error-msg">
          <span className="message-icon">⚠️</span>
          <span className="message-text">Error displaying search results</span>
        </div>
      );
    }
  };

  const renderSingleMessage = (message, index) => {
    const { role } = message;
    
    if (role === 'system') {
      return <SystemMessage key={message.id} message={message} />;
    }

    if (role === 'user') {
      return <UserMessage key={message.id} message={message} />;
    }

    // Handle assistant messages without tool responses (e.g., ask_user_question waiting for answer)
    if (role === 'assistant' && message.toolCalls && message.toolCalls.length > 0) {
      const toolName = message.toolCalls[0].function.name;
      
      // For ask_user_question, render the question
      if (toolName === 'ask_user_question') {
        try {
          const toolCall = message.toolCalls[0];
          const toolArgs = typeof toolCall.function.arguments === 'string' 
            ? JSON.parse(toolCall.function.arguments)
            : toolCall.function.arguments;
          
          return (
            <div key={message.id} className="message-humanized question-msg">
              <div className="message-icon">💬</div>
              <div className="message-content">
                <div className="message-text">
                  <strong>Agent asks:</strong> {toolArgs.question}
                </div>
                {toolArgs.context && (
                  <div className="message-context">
                    <em>{toolArgs.context}</em>
                  </div>
                )}
              </div>
            </div>
          );
        } catch (error) {
          console.error('Error parsing ask_user_question:', error, message);
          return (
            <div key={message.id} className="message-humanized error-msg">
              <span className="message-icon">⚠️</span>
              <span className="message-text">Error displaying question</span>
            </div>
          );
        }
      }
    }

    return null;
  };

  const renderToolPairMessage = (group, index) => {
    const { assistant, tool, toolName } = group;
    
    // create_plan: Show in plan section format, hide tool message
    if (toolName === 'create_plan') {
      return <PlanMessage key={assistant.id} assistant={assistant} />;
    }

    // message_for_user: Show as bubble with emoji, hide tool message
    if (toolName === 'message_for_user') {
      try {
        const toolCall = assistant.toolCalls[0];
        const toolArgs = typeof toolCall.function.arguments === 'string' 
          ? JSON.parse(toolCall.function.arguments)
          : toolCall.function.arguments;
        
        const category = toolArgs.category || 'info';
        const emoji = getCategoryEmoji(category);
        
        console.log('[AgentThinkingViewer] Rendering message_for_user:', toolArgs.message);
        
        return (
          <div key={assistant.id} className={`message-humanized bubble-msg category-${category}`}>
            <span className="message-icon">{emoji}</span>
            <div className="message-bubble">
              {toolArgs.message}
            </div>
          </div>
        );
      } catch (error) {
        console.error('Error parsing message_for_user:', error, assistant);
        // Return error display instead of nothing
        return (
          <div key={assistant.id} className="message-humanized error-msg">
            <span className="message-icon">⚠️</span>
            <span className="message-text">Error displaying message</span>
          </div>
        );
      }
    }

    // search_documents: Hide assistant, show "I found N documents"
    if (toolName === 'search_documents') {
      return <SearchMessage key={assistant.id} assistant={assistant} tool={tool} />;
    }

    // draft_section: "I drafted X section" with link
    if (toolName === 'draft_section') {
      try {
        const toolCall = assistant.toolCalls[0];
        const toolArgs = typeof toolCall.function.arguments === 'string' 
          ? JSON.parse(toolCall.function.arguments)
          : toolCall.function.arguments;
        
        const toolResult = tool.content ? (typeof tool.content === 'string' ? JSON.parse(tool.content) : tool.content) : {};
        const sectionId = toolArgs.section_id || toolResult.section?.id;
        const sectionTitle = toolResult.section?.title || sectionId;
        
        // Find the section index in the memo
        const sectionIndex = memoSections.findIndex(s => s.id === sectionId);
        
        // Get memo ID from URL
        const memoId = window.location.pathname.split('/').pop();
        const sectionLink = sectionIndex >= 0 
          ? `/edit-memo/${memoId}#section-${sectionIndex}`
          : `/edit-memo/${memoId}`;
        
        return (
          <div key={assistant.id} className="message-humanized draft-msg">
            <span className="message-icon">✍️</span>
            <span className="message-text">Sub-agent drafted </span>
            <a href={sectionLink} className="section-link">
              {sectionTitle}
            </a>
          </div>
        );
      } catch (error) {
        console.error('Error parsing draft_section:', error, assistant, tool);
        return (
          <div key={assistant.id} className="message-humanized error-msg">
            <span className="message-icon">⚠️</span>
            <span className="message-text">Error displaying draft section</span>
          </div>
        );
      }
    }

    // web_search: "I searched web with query..."
    if (toolName === 'web_search' || toolName === 'search_web') {
      try {
        const toolCall = assistant.toolCalls[0];
        const toolArgs = typeof toolCall.function.arguments === 'string' 
          ? JSON.parse(toolCall.function.arguments)
          : toolCall.function.arguments;
        
        const query = toolArgs.query || toolArgs.search_term;
        
        return (
          <div key={assistant.id} className="message-humanized websearch-msg">
            <span className="message-icon">🌐</span>
            <span className="message-text">I searched the web with query: </span>
            <span className="search-query">"{query}"</span>
          </div>
        );
      } catch (error) {
        console.error('Error parsing web_search arguments:', error, assistant);
        return (
          <div key={assistant.id} className="message-humanized error-msg">
            <span className="message-icon">⚠️</span>
            <span className="message-text">Error displaying web search</span>
          </div>
        );
      }
    }

    // ask_user_question: Show question and answer
    if (toolName === 'ask_user_question') {
      try {
        const toolCall = assistant.toolCalls[0];
        const toolArgs = typeof toolCall.function.arguments === 'string' 
          ? JSON.parse(toolCall.function.arguments)
          : toolCall.function.arguments;
        
        // Parse tool response to get the user's answer
        const toolResult = tool.content ? (typeof tool.content === 'string' ? JSON.parse(tool.content) : tool.content) : {};
        const userAnswer = toolResult.answer;
        
        return (
          <div key={assistant.id}>
            {/* Question from agent */}
            <div className="message-humanized question-msg">
              <div className="message-icon">💬</div>
              <div className="message-content">
                <div className="message-text">
                  <strong>Agent asks:</strong> {toolArgs.question}
                </div>
                {toolArgs.context && (
                  <div className="message-context">
                    <em>{toolArgs.context}</em>
                  </div>
                )}
              </div>
            </div>
            
            {/* User's answer */}
            {userAnswer && (
              <div className="message-humanized answer-msg">
                <div className="message-icon">👤</div>
                <div className="message-content">
                  <div className="message-text">
                    <strong>You answered:</strong> {userAnswer}
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      } catch (error) {
        console.error('Error parsing ask_user_question:', error, assistant);
        return (
          <div key={assistant.id} className="message-humanized error-msg">
            <span className="message-icon">⚠️</span>
            <span className="message-text">Error displaying question</span>
          </div>
        );
      }
    }

    // get_current_memo_state: "I reviewed the current memo state"
    if (toolName === 'get_current_memo_state') {
      return (
        <div key={assistant.id} className="message-humanized state-msg">
          <span className="message-icon">📄</span>
          <span className="message-text">I reviewed the current memo state</span>
        </div>
      );
    }

    // Default: Show tool call in original format
    try {
      const toolCall = assistant.toolCalls[0];
      const toolArgs = typeof toolCall.function.arguments === 'string' 
        ? JSON.parse(toolCall.function.arguments)
        : toolCall.function.arguments;
      
      return (
        <div key={assistant.id} className="message tool-call-msg">
          <div className="message-header">
            <span className="message-icon">🔧</span>
            <span className="message-role">{toolName}</span>
            <span className="message-time">{new Date(assistant.createdAt).toLocaleTimeString()}</span>
          </div>
          <div className="message-content">
            <pre>{JSON.stringify(toolArgs, null, 2)}</pre>
          </div>
          <div className="tool-result">
            <strong>Result:</strong>
            <pre>{tool.content}</pre>
          </div>
        </div>
      );
    } catch (error) {
      console.error('Error rendering tool pair:', error, assistant, tool);
      return (
        <div key={assistant.id} className="message-humanized error-msg">
          <span className="message-icon">⚠️</span>
          <span className="message-text">Error displaying message</span>
        </div>
      );
    }
  };

  return (
    <div className={`agent-thinking-viewer ${pendingQuestions.length > 0 ? 'has-questions' : ''}`}>
      <div className="viewer-header">
        <h3>🧠 Agent Thinking Process</h3>
        {status && (
          <div className={`status-badge status-${status.status}`}>
            {status.status}
          </div>
        )}
      </div>

      {status && status.plan && (
        <div className="plan-section">
          <h4 onClick={() => setShowPlan(!showPlan)}>
            📋 Plan {showPlan ? '▼' : '▶'}
          </h4>
          {showPlan && (
            <div className="plan-content">
              <p><strong>Strategy:</strong> {status.plan.overall_strategy}</p>
              <div className="sections-plan">
                {status.plan.sections && status.plan.sections.map(s => (
                  <div 
                    key={s.sectionId} 
                    className={`section-plan ${status.completedSections?.includes(s.sectionId) ? 'completed' : ''}`}
                  >
                    <span className="section-order">{s.order}</span>
                    <span className="section-id">{s.sectionId}</span>
                    <span className="section-approach">{s.approach}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="messages-container">
        {groupMessages().map(renderMessage)}
        <div ref={messagesEndRef} />
      </div>

      {/* Chat Input - Show when agent is awaiting user response */}
      {status?.status === 'awaiting_user' && pendingQuestions.length > 0 && (
        <div className="chat-input-section">
          <form onSubmit={handleAnswerQuestion} className="chat-input-form">
            <input
              type="text"
              className="chat-input"
              placeholder="Type your answer..."
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              autoFocus
            />
            <button 
              type="submit"
              className="chat-send-button"
              disabled={!userAnswer.trim()}
            >
              Send ➤
            </button>
          </form>
        </div>
      )}

      {/* Thinking Indicator - Show when agent is actively processing */}
      {status && ['initializing', 'planning', 'drafting'].includes(status.status) && (
        <div className="thinking-indicator">
          <div className="thinking-content">
            <div className="thinking-dots">
              <span className="dot"></span>
              <span className="dot"></span>
              <span className="dot"></span>
            </div>
            <span className="thinking-text">Agent is thinking...</span>
          </div>
        </div>
      )}

      {status?.error && (
        <div className="error-section">
          <strong>❌ Error:</strong> {status.error}
        </div>
      )}
    </div>
  );
};

export default AgentThinkingViewer;

