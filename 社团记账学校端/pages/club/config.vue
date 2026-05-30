<template>
	<view class="uni-container">
		<uni-card>
			<text class="uni-title">学校配置</text>
			<uni-forms ref="form" v-model="formData" :rules="rules" validate-trigger="bind" @submit="submit">
				<uni-forms-item name="schoolCode" label="学校验证码" required>
					<uni-easyinput v-model="formData.schoolCode" placeholder="学生创建社团时需要输入的验证码" />
				</uni-forms-item>
				<view class="uni-button-group">
					<button @click="submitForm" type="primary">保存</button>
				</view>
			</uni-forms>
		</uni-card>
	</view>
</template>

<script>
export default {
	data() {
		return {
			formData: { schoolCode: '' },
			rules: {
				schoolCode: { rules: [{ required: true, errorMessage: '请输入学校验证码' }] }
			}
		}
	},
	onReady() { this.loadConfig() },
	methods: {
		async loadConfig() {
			try {
				const clubCo = uniCloud.importObject('club-co')
				const config = await clubCo.getConfig('schoolCode')
				if (config) this.formData.schoolCode = config.value
			} catch (err) {
				console.error('加载配置失败', err)
			}
		},
		submitForm() { this.$refs.form.submit() },
		async submit(event) {
			const { value, errors } = event.detail
			if (errors) return
			try {
				const clubCo = uniCloud.importObject('club-co')
				await clubCo.setConfig('schoolCode', value.schoolCode, '学校验证码，学生创建社团时使用')
				uni.showToast({ title: '保存成功' })
			} catch (err) {
				uni.showModal({ content: err.message || '保存失败', showCancel: false })
			}
		}
	}
}
</script>

<style lang="scss">
.uni-title { font-size: 18px; font-weight: bold; display: block; margin-bottom: 16px; }
</style>
