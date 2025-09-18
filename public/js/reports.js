// Reports Generation Module
class ReportsManager {
    constructor(proctorSystem) {
        this.proctorSystem = proctorSystem;
    }

    /**
     * Generate PDF Report with actual candidate name
     */
    async generatePDFReport() {
        try {
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();
            
            // Get current user information
            const currentUser = this.proctorSystem.currentUser;
            const candidateName = this.getCandidateName(currentUser);
            const sessionDuration = document.getElementById('sessionDuration').textContent;
            const sessionDate = new Date();

            // Header with branding
            doc.setFontSize(22);
            doc.setTextColor(99, 102, 241);
            doc.text('ProctorVision', 20, 25);
            doc.setFontSize(16);
            doc.text('Interview Proctoring Report', 20, 35);

            // Add horizontal line
            doc.setLineWidth(0.5);
            doc.setDrawColor(99, 102, 241);
            doc.line(20, 40, 190, 40);

            // Candidate Information Section
            doc.setFontSize(14);
            doc.setTextColor(0, 0, 0);
            doc.text('Candidate Information:', 20, 55);
            
            doc.setFontSize(12);
            doc.text(`Name: ${candidateName}`, 25, 65);
            doc.text(`Email: ${currentUser.email}`, 25, 75);
            doc.text(`User ID: ${currentUser.uid}`, 25, 85);
            doc.text(`Session ID: ${this.proctorSystem.sessionId}`, 25, 95);

            // Session Details Section
            doc.setFontSize(14);
            doc.text('Session Details:', 20, 115);
            
            doc.setFontSize(12);
            doc.text(`Date: ${sessionDate.toLocaleDateString()}`, 25, 125);
            doc.text(`Time: ${sessionDate.toLocaleTimeString()}`, 25, 135);
            doc.text(`Duration: ${sessionDuration}`, 25, 145);
            doc.text(`Status: ${this.getSessionStatus()}`, 25, 155);

            // Performance Statistics Section
            doc.setFontSize(14);
            doc.text('Performance Statistics:', 20, 175);
            
            doc.setFontSize(12);
            const stats = this.proctorSystem.stats;
            doc.text(`Focus Losses: ${stats.focusLosses}`, 25, 185);
            doc.text(`Security Violations: ${stats.violations}`, 25, 195);
            doc.text(`Final Integrity Score: ${stats.integrityScore}%`, 25, 205);

            // Score interpretation
            const scoreInterpretation = this.getScoreInterpretation(stats.integrityScore);
            doc.setTextColor(this.getScoreColor(stats.integrityScore));
            doc.text(`Assessment: ${scoreInterpretation}`, 25, 215);
            doc.setTextColor(0, 0, 0);

            // Event Log Section
            doc.setFontSize(14);
            doc.text('Detailed Event Log:', 20, 235);
            
            doc.setFontSize(10);
            let yPos = 245;
            
            if (this.proctorSystem.events.length === 0) {
                doc.text('No events recorded during this session.', 25, yPos);
            } else {
                // Add table headers
                doc.setFont(undefined, 'bold');
                doc.text('Time', 25, yPos);
                doc.text('Event Type', 60, yPos);
                doc.text('Description', 120, yPos);
                yPos += 5;
                
                // Add line under headers
                doc.line(25, yPos, 185, yPos);
                yPos += 8;
                
                doc.setFont(undefined, 'normal');
                
                // Add events (limit to first 20 to fit on page)
                const eventsToShow = this.proctorSystem.events.slice(0, 20);
                
                eventsToShow.forEach((event) => {
                    if (yPos > 270) {
                        doc.addPage();
                        yPos = 20;
                        
                        // Repeat headers on new page
                        doc.setFont(undefined, 'bold');
                        doc.text('Time', 25, yPos);
                        doc.text('Event Type', 60, yPos);
                        doc.text('Description', 120, yPos);
                        yPos += 5;
                        doc.line(25, yPos, 185, yPos);
                        yPos += 8;
                        doc.setFont(undefined, 'normal');
                    }
                    
                    // Format event data
                    const eventTime = event.timestamp || 'Unknown';
                    const eventSeverity = this.formatSeverity(event.severity);
                    const eventMessage = this.truncateText(event.message, 40);
                    
                    doc.text(eventTime, 25, yPos);
                    doc.text(eventSeverity, 60, yPos);
                    doc.text(eventMessage, 120, yPos);
                    yPos += 7;
                });

                // Show if there are more events
                if (this.proctorSystem.events.length > 20) {
                    doc.setFont(undefined, 'italic');
                    doc.text(`... and ${this.proctorSystem.events.length - 20} more events`, 25, yPos + 5);
                }
            }

            // Footer
            doc.setFontSize(8);
            doc.setTextColor(100, 100, 100);
            const footerY = doc.internal.pageSize.height - 15;
            doc.text(`Generated by ProctorVision on ${sessionDate.toLocaleString()}`, 20, footerY);
            doc.text(`Report ID: ${this.generateReportId()}`, 20, footerY + 5);

            // Save the PDF with candidate name in filename
            const fileName = `ProctorVision_Report_${this.sanitizeFileName(candidateName)}_${sessionDate.getTime()}.pdf`;
            doc.save(fileName);
            
            // Log the action
            await this.proctorSystem.logEvent('PDF report generated', 'info', 'fas fa-file-pdf');
            this.proctorSystem.showToast(`PDF report generated for ${candidateName}`, 'success');
            
            return fileName;
            
        } catch (error) {
            console.error('Error generating PDF report:', error);
            this.proctorSystem.showToast('Failed to generate PDF report', 'error');
            throw error;
        }
    }

    /**
     * Generate CSV Report with actual candidate name
     */
    async generateCSVReport() {
        try {
            const currentUser = this.proctorSystem.currentUser;
            const candidateName = this.getCandidateName(currentUser);
            const sessionDate = new Date();
            
            // CSV Header
            const csvData = [
                ['ProctorVision Interview Report'],
                ['Generated:', sessionDate.toLocaleString()],
                [''],
                ['CANDIDATE INFORMATION'],
                ['Name', candidateName],
                ['Email', currentUser.email],
                ['User ID', currentUser.uid],
                ['Session ID', this.proctorSystem.sessionId],
                [''],
                ['SESSION DETAILS'],
                ['Date', sessionDate.toLocaleDateString()],
                ['Duration', document.getElementById('sessionDuration').textContent],
                ['Status', this.getSessionStatus()],
                [''],
                ['PERFORMANCE STATISTICS'],
                ['Focus Losses', this.proctorSystem.stats.focusLosses],
                ['Security Violations', this.proctorSystem.stats.violations],
                ['Integrity Score', this.proctorSystem.stats.integrityScore + '%'],
                ['Assessment', this.getScoreInterpretation(this.proctorSystem.stats.integrityScore)],
                [''],
                ['DETAILED EVENT LOG'],
                ['Timestamp', 'Event Type', 'Severity', 'Description']
            ];

            // Add events
            if (this.proctorSystem.events.length === 0) {
                csvData.push(['No events recorded', '', '', '']);
            } else {
                this.proctorSystem.events.forEach(event => {
                    csvData.push([
                        event.fullTimestamp ? event.fullTimestamp.toISOString() : event.timestamp,
                        this.formatSeverity(event.severity),
                        event.severity.toUpperCase(),
                        event.message
                    ]);
                });
            }

            // Convert to CSV string
            const csvContent = csvData.map(row => 
                row.map(cell => `"${String(cell).replace(/"/g, '""')}"`)
                   .join(',')
            ).join('\n');

            // Create and download file
            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const url = window.URL.createObjectURL(blob);
            
            const a = document.createElement('a');
            a.href = url;
            const fileName = `ProctorVision_Data_${this.sanitizeFileName(candidateName)}_${sessionDate.getTime()}.csv`;
            a.download = fileName;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);

            // Log the action
            await this.proctorSystem.logEvent('CSV data exported', 'info', 'fas fa-file-csv');
            this.proctorSystem.showToast(`CSV data exported for ${candidateName}`, 'success');
            
            return fileName;
            
        } catch (error) {
            console.error('Error generating CSV report:', error);
            this.proctorSystem.showToast('Failed to generate CSV report', 'error');
            throw error;
        }
    }

    /**
     * Save report to Firebase Cloud Storage
     */
    async saveReportToCloud() {
        try {
            const currentUser = this.proctorSystem.currentUser;
            const candidateName = this.getCandidateName(currentUser);
            const sessionDate = new Date();

            const reportData = {
                // Candidate Information
                candidate: {
                    name: candidateName,
                    email: currentUser.email,
                    userId: currentUser.uid,
                    profilePicture: currentUser.photoURL || null
                },
                
                // Session Information
                session: {
                    sessionId: this.proctorSystem.sessionId,
                    startTime: this.proctorSystem.sessionStartTime,
                    endTime: sessionDate,
                    duration: document.getElementById('sessionDuration').textContent,
                    status: this.getSessionStatus()
                },
                
                // Performance Data
                performance: {
                    focusLosses: this.proctorSystem.stats.focusLosses,
                    violations: this.proctorSystem.stats.violations,
                    integrityScore: this.proctorSystem.stats.integrityScore,
                    assessment: this.getScoreInterpretation(this.proctorSystem.stats.integrityScore)
                },
                
                // Event Log
                events: this.proctorSystem.events.map(event => ({
                    timestamp: event.fullTimestamp ? event.fullTimestamp.toISOString() : event.timestamp,
                    message: event.message,
                    severity: event.severity,
                    icon: event.icon
                })),
                
                // Metadata
                metadata: {
                    reportGeneratedAt: firebase.firestore.FieldValue.serverTimestamp(),
                    reportId: this.generateReportId(),
                    version: '1.0.0',
                    generatedBy: 'ProctorVision System'
                }
            };

            // Save to Firestore
            await db.collection('reports').doc(this.proctorSystem.sessionId).set(reportData);
            
            // Log the action
            await this.proctorSystem.logEvent('Report saved to cloud', 'info', 'fas fa-cloud-upload-alt');
            this.proctorSystem.showToast(`Report saved to cloud for ${candidateName}`, 'success');
            
            return this.proctorSystem.sessionId;
            
        } catch (error) {
            console.error('Error saving report to cloud:', error);
            this.proctorSystem.showToast('Failed to save report to cloud', 'error');
            throw error;
        }
    }

    // Helper Methods
    getCandidateName(user) {
        if (user.displayName && user.displayName.trim() !== '') {
            return user.displayName.trim();
        }
        
        // Extract name from email if no display name
        const emailName = user.email.split('@')[0];
        return this.formatEmailName(emailName);
    }

    formatEmailName(emailName) {
        // Convert email username to proper name format
        return emailName
            .replace(/[._-]/g, ' ') // Replace dots, underscores, hyphens with spaces
            .split(' ')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
            .join(' ');
    }

    sanitizeFileName(name) {
        // Remove invalid characters for filename
        return name.replace(/[^a-zA-Z0-9_-]/g, '_');
    }

    getSessionStatus() {
        if (this.proctorSystem.isRecording) {
            return 'Recording In Progress';
        }
        return 'Completed';
    }

    getScoreInterpretation(score) {
        if (score >= 90) return 'Excellent - No concerns detected';
        if (score >= 80) return 'Good - Minor issues detected';
        if (score >= 70) return 'Fair - Some concerns noted';
        if (score >= 60) return 'Poor - Multiple violations detected';
        return 'Critical - Serious integrity issues';
    }

    getScoreColor(score) {
        if (score >= 80) return [16, 185, 129]; // Green
        if (score >= 60) return [245, 158, 11]; // Orange
        return [239, 68, 68]; // Red
    }

    formatSeverity(severity) {
        const severityMap = {
            'info': 'Information',
            'warning': 'Warning',
            'error': 'Violation'
        };
        return severityMap[severity] || severity;
    }

    truncateText(text, maxLength) {
        if (text.length <= maxLength) return text;
        return text.substring(0, maxLength - 3) + '...';
    }

    generateReportId() {
        return 'RPT-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5).toUpperCase();
    }
}

// Export for use in other modules
window.ReportsManager = ReportsManager;