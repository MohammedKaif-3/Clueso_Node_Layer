import axios from 'axios';

const BREVO_API_KEY = process.env.BREVO_API_KEY; 

const transporter = {
    async sendMail({to, subject, htmlContent }) {
        try {
            const response = await axios.post(
                'https://api.brevo.com/v3/smtp/email',
                {
                    sender: { name: "Clueso", email: process.env.SENDER_EMAIL },
                    to: Array.isArray(to) ? to.map(email => ({ email })) : [{ email: to }],
                    subject,
                    htmlContent
                },
                {
                    headers: {
                        'accept': 'application/json',
                        'api-key': BREVO_API_KEY,
                        'content-type': 'application/json'
                    }
                }
            );

            // console.log("Email sent:", response.data);
            return response.data;
        } catch (error) {
            console.error("Error sending email:", error.response ? error.response.data : error.message);
            throw error;
        }
    }
};

export default transporter;
