const axios = require('axios');

class Base44Service {
  constructor() {
    this.apiKey = process.env.BASE44_API_KEY;
    // Base44 API URL - adjust according to your Base44 instance
    this.baseUrl = 'https://api.base44.com/v1';
    this.timeout = 10000; // 10 seconds
  }

  /**
   * Update a Base44 record with verification data
   * @param {string} recordId - The Base44 record ID
   * @param {Object} updateData - The data to update (only supplied fields will be updated)
   * @returns {Promise<Object>} - The update result
   */
  async updateRecord(recordId, updateData) {
    if (!this.apiKey) {
      throw new Error('Base44 API key not configured');
    }

    if (!recordId) {
      throw new Error('Base44 record ID is required');
    }

    try {
      const response = await axios.patch(
        `${this.baseUrl}/tables/vehicles/records/${recordId}`, // Adjust table name as needed
        updateData,
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: this.timeout
        }
      );

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      // Handle Base44-specific errors
      if (error.response) {
        const status = error.response.status;
        if (status === 401) {
          throw new Error('Base44 API authentication failed');
        } else if (status === 429) {
          throw new Error('Base44 API rate limit exceeded');
        } else if (status >= 500) {
          throw new Error('Base44 API server error');
        }
      }
      throw new Error(`Base44 update failed: ${error.message}`);
    }
  }

  /**
   * Get a Base44 record (optional, if needed for verification)
   * @param {string} recordId - The Base44 record ID
   * @returns {Promise<Object>} - The record data
   */
  async getRecord(recordId) {
    if (!this.apiKey) {
      throw new Error('Base44 API key not configured');
    }

    if (!recordId) {
      throw new Error('Base44 record ID is required');
    }

    try {
      const response = await axios.get(
        `${this.baseUrl}/tables/vehicles/records/${recordId}`, // Adjust table name as needed
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: this.timeout
        }
      );

      return {
        success: true,
        data: response.data
      };
    } catch (error) {
      if (error.response) {
        const status = error.response.status;
        if (status === 401) {
          throw new Error('Base44 API authentication failed');
        } else if (status === 429) {
          throw new Error('Base44 API rate limit exceeded');
        } else if (status >= 500) {
          throw new Error('Base44 API server error');
        }
      }
      throw new Error(`Base44 get record failed: ${error.message}`);
    }
  }
}

module.exports = new Base44Service();
