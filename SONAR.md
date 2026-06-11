# SonarQube Configuration and Setup Guide

This guide details the setup and execution of SonarQube analysis for both the Spring Boot backend and React frontend.

---

## 1. Running SonarQube Server locally

SonarQube runs locally inside a Docker container. Use the following commands to start the server:

```bash
# 1. Pull the official SonarQube Docker image
docker pull sonarqube:community

# 2. Run the container on port 9000
docker run -d --name sonarqube -p 9000:9000 sonarqube:community
```

Once running, navigate to [http://localhost:9000](http://localhost:9000) (Default credentials: login `admin`, password `admin`).

---

## 2. Spring Boot Backend Setup

### Configuration
1. Added the `sonar-maven-plugin` to `pom.xml`.
2. Created [sonar-project.properties](file:///c:/Users/kousa/Desktop/CMS/backend/sonar-project.properties) in the backend root directory.

### Running Analysis
Compile the project and run the Maven sonar goal:
```bash
cd backend
mvn clean compile
mvn sonar:sonar -Dsonar.host.url=http://localhost:9000
```

---

## 3. React Frontend Setup

### Configuration
1. Installed `sonarqube-scanner` as a devDependency in the frontend.
2. Configured [sonar-project.properties](file:///c:/Users/kousa/Desktop/CMS/frontend/sonar-project.properties) to point to the `src/` directory while excluding `node_modules` and build directories.
3. Added the scan script to `package.json`.

### Running Analysis
Run the npm script:
```bash
cd frontend
npm run sonar
```

---

## 4. Configuring Quality Gates

To ensure code quality and fail builds on any new critical issues:

1. Open the SonarQube Dashboard at `http://localhost:9000` and sign in.
2. Navigate to **Quality Gates** in the top menu bar.
3. Click **Create** to create a new Quality Gate (e.g., name it `CMS Gate`).
4. Click **Add Condition** under **On New Code**.
5. Select **Critical Issues** (or **Blocker Issues**) as the metric.
6. Set the condition:
   - **Operator**: `is greater than`
   - **Value**: `0`
7. Save the condition.
8. Go to **Projects**, select your backend and frontend projects, and associate them with your newly created `CMS Gate` quality gate.
9. Any subsequent analysis with new critical issues will fail the quality gate assessment.
