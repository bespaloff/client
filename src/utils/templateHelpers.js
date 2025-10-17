/**
 * Helper utilities for template management
 */

/**
 * Formats a timestamp to a human-readable date string
 * @param {number} timestamp - Unix timestamp
 * @returns {string} Formatted date string
 */
export const formatDate = (timestamp) => {
  return new Date(timestamp).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

/**
 * Parses and validates sections data
 * @param {*} sections - Raw sections data (could be string, array, or other)
 * @returns {Array} Validated array of sections
 */
export const parseSections = (sections) => {
  let parsedSections = sections || [];
  
  if (typeof parsedSections === 'string') {
    try {
      parsedSections = JSON.parse(parsedSections);
    } catch (e) {
      console.error('Failed to parse sections:', e);
      parsedSections = [];
    }
  }
  
  if (!Array.isArray(parsedSections)) {
    parsedSections = [];
  }
  
  return parsedSections;
};

/**
 * Creates a new section object with default values
 * @param {number} order - The order/index of the section
 * @returns {Object} New section object
 */
export const createNewSection = (order) => {
  return {
    id: `section_${Date.now()}`,
    title: 'New Section',
    description: '',
    order: order,
    required: false
  };
};

/**
 * Validates template form data
 * @param {Object} formData - Template form data
 * @returns {Object} Validation result {isValid: boolean, errors: Array}
 */
export const validateTemplateData = (formData) => {
  const errors = [];
  
  if (!formData.name || formData.name.trim() === '') {
    errors.push('Template name is required');
  }
  
  if (!Array.isArray(formData.sections)) {
    errors.push('Sections must be an array');
  } else {
    formData.sections.forEach((section, index) => {
      if (!section.title || section.title.trim() === '') {
        errors.push(`Section ${index + 1} must have a title`);
      }
    });
  }
  
  return {
    isValid: errors.length === 0,
    errors
  };
};

