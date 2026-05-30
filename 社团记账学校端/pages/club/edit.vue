<template>
	<view class="uni-container">
		<uni-forms ref="form" v-model="formData" :rules="rules" validate-trigger="bind" @submit="submit">
			<uni-forms-item name="name" label="社团名称" required>
				<uni-easyinput v-model="formData.name" placeholder="请输入社团名称" />
			</uni-forms-item>
			<uni-forms-item name="inviteCode" label="邀请码" required>
				<uni-easyinput v-model="formData.inviteCode" placeholder="6位邀请码" :disabled="!!formData._id" />
			</uni-forms-item>
			<uni-forms-item name="budget" label="月预算(元)" required>
				<uni-easyinput v-model="formData.budget" type="number" placeholder="请输入月度预算" />
			</uni-forms-item>
			<uni-forms-item name="status" label="状态">
				<switch @change="binddata('status', $event.detail.value)" :checked="formData.status === 0" />
			</uni-forms-item>
			<view class="uni-button-group">
				<button @click="submitForm" type="primary">提交</button>
				<navigator open-type="navigateBack"><button>返回</button></navigator>
			</view>
		</uni-forms>
	</view>
</template>

<script>
const db = uniCloud.database()

export default {
	data() {
		return {
			formData: {
				name: '',
				inviteCode: '',
				budget: 0,
				status: 0,
				createdBy: ''
			},
			rules: {
				name: { rules: [{ required: true, errorMessage: '请输入社团名称' }] },
				inviteCode: { rules: [{ required: true, errorMessage: '请输入邀请码' }, { pattern: /^[A-Za-z0-9]{6}$/, errorMessage: '邀请码必须为6位' }] },
				budget: { rules: [{ required: true, errorMessage: '请输入预算' }] }
			}
		}
	},
	onLoad(e) {
		if (e.id) {
			this.getDetail(e.id)
		} else {
			this.formData.createdBy = uniCloud.getCurrentUserInfo().uid
		}
	},
	methods: {
		async getDetail(id) {
			const { data } = await db.collection('club-clubs').doc(id).get()
			if (data.length) {
				this.formData = {
					...data[0],
					budget: data[0].budget ? (data[0].budget / 100).toFixed(2) : '0'
				}
			}
		},
		binddata(key, value) {
			this.formData[key] = value ? 0 : 1
		},
		submitForm() { this.$refs.form.submit() },
		async submit(event) {
			const { value, errors } = event.detail
			if (errors) return

			const data = {
				...value,
				budget: Math.round(parseFloat(value.budget) * 100),
				updatedAt: Date.now()
			}
			delete data._id

			try {
				if (this.formData._id) {
					await db.collection('club-clubs').doc(this.formData._id).update(data)
				} else {
					data.createdAt = Date.now()
					await db.collection('club-clubs').add(data)
				}
				uni.showToast({ title: '保存成功' })
				this.getOpenerEventChannel().emit('refreshData')
				setTimeout(() => uni.navigateBack(), 500)
			} catch (err) {
				uni.showModal({ content: err.message || '请求服务失败', showCancel: false })
			}
		}
	}
}
</script>
