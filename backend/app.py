import os
from flask import Flask, jsonify
from flask_cors import CORS
from dotenv import load_dotenv

load_dotenv()


def create_app(testing: bool = False) -> Flask:
    app = Flask(__name__)
    CORS(app, origins="*")

    if not testing:
        from database import init_db
        init_db()

    from routes.datasets import datasets_bp
    from routes.transactions import transactions_bp

    app.register_blueprint(datasets_bp, url_prefix="/api")
    app.register_blueprint(transactions_bp, url_prefix="/api")

    @app.get("/")
    def health():
        return jsonify({"status": "ok", "message": "DataMarketplace API is running"})

    @app.errorhandler(404)
    def not_found(_):
        return jsonify({"error": "Route not found"}), 404

    @app.errorhandler(405)
    def method_not_allowed(_):
        return jsonify({"error": "Method not allowed"}), 405

    @app.errorhandler(500)
    def internal_error(e):
        return jsonify({"error": "Internal server error", "detail": str(e)}), 500

    return app


if __name__ == "__main__":
    application = create_app()
    port = int(os.getenv("PORT", 5000))
    application.run(debug=True, port=port, host="0.0.0.0")
