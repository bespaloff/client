import { useState, useEffect, useCallback } from 'react';
import { templatesAPI } from '../services/api';
import { parseSections } from '../utils/templateHelpers';

/**
 * Custom hook for managing template data and operations
 * @param {string} templateId - The ID of the template to load
 * @returns {Object} Template state and methods
 */
export const useTemplate = (templateId) => {
  const [template, setTemplate] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    sections: []
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  // Load template data
  const loadTemplate = useCallback(async () => {
    try {
      setLoading(true);
      const data = await templatesAPI.getOne(templateId);
      setTemplate(data);
      
      const sections = parseSections(data.sections);
      
      setFormData({
        name: data.name,
        description: data.description || '',
        sections: sections
      });
      setError(null);
    } catch (err) {
      setError('Failed to load template');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [templateId]);

  // Load template on mount
  useEffect(() => {
    loadTemplate();
  }, [loadTemplate]);

  // Update template
  const saveTemplate = async () => {
    try {
      setSaving(true);
      setError(null);
      
      await templatesAPI.update(templateId, formData);
      
      setSuccess(true);
      // Auto-hide success message after 3 seconds
      setTimeout(() => {
        setSuccess(false);
      }, 3000);
      
      return { success: true };
    } catch (err) {
      const errorMessage = err.response?.data?.error || 'Failed to update template';
      setError(errorMessage);
      console.error(err);
      return { success: false, error: errorMessage };
    } finally {
      setSaving(false);
    }
  };

  // Update form field
  const updateField = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  // Update section
  const updateSection = (index, field, value) => {
    setFormData(prev => {
      const newSections = [...prev.sections];
      newSections[index] = {
        ...newSections[index],
        [field]: value
      };
      return {
        ...prev,
        sections: newSections
      };
    });
  };

  // Add section
  const addSection = () => {
    const newSection = {
      id: `section_${Date.now()}`,
      title: 'New Section',
      description: '',
      order: formData.sections.length + 1,
      required: false
    };
    
    setFormData(prev => ({
      ...prev,
      sections: [...prev.sections, newSection]
    }));
    
    return formData.sections.length; // Return index of new section
  };

  // Delete section
  const deleteSection = (index) => {
    setFormData(prev => {
      const newSections = prev.sections.filter((_, i) => i !== index);
      return {
        ...prev,
        sections: newSections
      };
    });
  };

  // Toggle section required status
  const toggleRequired = (index) => {
    setFormData(prev => {
      const newSections = [...prev.sections];
      newSections[index] = {
        ...newSections[index],
        required: !newSections[index].required
      };
      return {
        ...prev,
        sections: newSections
      };
    });
  };

  // Update entire form data (useful for restoring from history)
  const setFormDataDirectly = (data) => {
    setFormData({
      name: data.name,
      description: data.description || '',
      sections: parseSections(data.sections)
    });
  };

  return {
    template,
    formData,
    loading,
    saving,
    error,
    success,
    loadTemplate,
    saveTemplate,
    updateField,
    updateSection,
    addSection,
    deleteSection,
    toggleRequired,
    setFormData: setFormDataDirectly,
    setError,
    setSuccess
  };
};

